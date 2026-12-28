import { RuleCreator } from './rule-creator';
/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Shared hardcoded-database-credential detector (CWE-798).
 *
 * A password in source is a password in git history, in every fork, in every
 * CI log that echoes the file, and in the container image. Rotating it means
 * rewriting history, so in practice it never gets rotated.
 *
 * The detection is the same for every driver — a credential key with a literal
 * value inside a connection config, or a `scheme://user:pass@host` URL in a
 * connection position — so only the driver gate and the remediation copy differ.
 *
 * ## Two precision rules this factory enforces that a naive version does not
 *
 * `eslint-plugin-postgresql-security` shipped this detection first, and it
 * reports two shapes that are not findings:
 *
 *   - **Any `postgres://…` literal**, whether or not it carries credentials.
 *     `new Client('postgres://localhost:5432/app')` has no secret in it.
 *   - **Any `connectionString` literal**, on the same reasoning.
 *
 * Both fire on connection strings that are safe to commit, which is the
 * false-positive class that gets a security plugin switched off. Here a URL is
 * a finding only when it actually embeds a password, and a credential key is a
 * finding only when its value is a non-empty string literal.
 */

// AST_NODE_TYPES must come from the local shim, not upstream — it is an enum,
// so a *runtime value*, and `@typescript-eslint/utils` is an optional peer npm
// does not install. See sql-injection-rule.ts for the full note.
import { AST_NODE_TYPES } from '../ast-node-types';
import type { TSESLint, TSESTree } from '../types/estree/utils/index';
import { formatLLMMessage, MessageIcons } from '../messaging';
import { propertyKeyName } from './unscoped-mutation-rule';
import { createModuleEvidence } from './module-evidence';
import { isTestFilePath } from './rule-creator';
import { createOriginClassifier } from './driver-origin';
import {
  type ConfigShape,
  configShapeEvidence,
  passedToForeign,
  possibleValues,
} from './connection-config';
import { envOf, valueAt } from './value-follow';
import {
  looksLikeConnectionConfig,
  inConnectionPosition,
  within,
} from './require-tls-rule';

/**
 * Two ids because the fixes differ in shape.
 *
 * A `password` property is replaced in place with `process.env.…`. A URL has
 * to be rebuilt, or — better — split so the secret never sits in the string.
 */
export type HardcodedCredentialsMessageIds =
  | 'hardcodedPassword'
  | 'credentialsInUrl';

export interface HardcodedCredentialsRuleConfig {
  /**
   * The rule's own `meta.type` + `meta.docs`, spelled out by the caller.
   *
   * Deliberately not derived in here: `scripts/audit-rule-meta-completeness.ts`
   * statically parses each rule's source, so metadata hidden inside a factory
   * is invisible to it.
   */
  readonly meta: {
    readonly type: 'problem';
    readonly docs: {
      readonly description: string;
      readonly url: string;
      readonly cwe: string;
      readonly cweJustification?: string;
      readonly cvss: number;
      readonly confidence: 'high' | 'medium' | 'low';
    };
  };
  /** Driver modules — the plugin-scope gate. */
  readonly modules: readonly string[];
  /** Extra keys that mark an object as this driver's connection config. */
  readonly connectionKeys?: readonly string[];
  /** URL schemes this driver accepts, e.g. `['postgres', 'postgresql']`. */
  readonly urlSchemes: readonly string[];
  /**
   * The driver's config-file contracts — a sequelize-cli `{ dialect:
   * 'mysql', username }` — that mark a file with no driver import as the
   * driver's.
   */
  readonly configShapes?: readonly ConfigShape[];
  /**
   * Argument index of a positional password in the driver's constructor —
   * `new Sequelize(database, username, password, options)`.
   */
  readonly positionalPassword?: number;
  /** Remediation for a literal credential property. */
  readonly fix: string;
  /** Remediation for a credential embedded in a URL. */
  readonly urlFix: string;
  readonly documentationLink: string;
}

/**
 * Keys whose literal value is a secret.
 *
 * `user` / `username` are deliberately absent. A committed username is poor
 * practice but it is not a credential, and reporting it doubles the noise for
 * no change in exploitability.
 */
const CREDENTIAL_KEYS = [
  'password',
  'pass',
  'pwd',
  'secret',
  'passwd',
  'auth',
] as const;

/**
 * Connection-shape hints.
 *
 * Deliberately narrower than the `require-tls` list, which includes `password`,
 * `user` and `username`. Here those cannot count as evidence: the credential
 * *is* the finding, so letting it also prove "this is a connection config"
 * makes the rule circular. `{ password, confirm }` is a signup form and
 * `{ user, password }` is a login form — both would report, and reporting the
 * login form of every app that also uses a database is precisely the noise that
 * gets a security plugin switched off.
 *
 * A real connection names somewhere to connect to.
 */
const DEFAULT_CONNECTION_KEYS = [
  'host',
  'hostname',
  'port',
  'database',
  'connectionString',
  'socketPath',
  'uri',
  'url',
  'connection',
  'pool',
  'schema',
] as const;

/**
 * Does this URL embed a password?
 *
 * Requires the `user:pass@` form specifically. `postgres://localhost:5432/app`
 * and `postgres://app@host/db` carry no secret and are safe to commit — the
 * whole point of this helper is that they do not report.
 *
 * The username may be empty, so `postgres://:pw@host/db` reports: that is a
 * real password. The known over-match is `scheme://host:5432@other/db`, where
 * a host:port lands in the userinfo slot and `5432` reads as the password.
 * That URL is malformed for every driver here, so accepting the over-match is
 * cheaper than a parser — but it is a deliberate choice, not an oversight.
 */
export function urlEmbedsCredentials(
  value: string,
  schemes: readonly string[],
): boolean {
  // `:` is excluded from the username class on purpose. With it in, the two
  // quantifiers around the delimiter are ambiguous — `a://` followed by many
  // colons gives the engine O(n) ways to split them, which CodeQL flags as
  // js/polynomial-redos (measured: 32ms at n=8000, versus 0.01ms here).
  // Userinfo cannot contain a raw colon anyway — the first one *is* the
  // delimiter — so excluding it is both faster and more correct.
  const match = /^([a-z][a-z0-9+.-]*):\/\/([^/@\s:]*:[^/@\s]+)@/i.exec(value);
  if (match === null) return false;
  return schemes.some(
    (scheme) => scheme.toLowerCase() === match[1]!.toLowerCase(),
  );
}

/**
 * The static string value of a node, or `undefined` if it has none.
 *
 * A template literal with no interpolations is a string constant that happens
 * to use backticks — `password: \`hunter2\`` is exactly as committed, exactly
 * as unrotatable, as the single-quoted spelling. Reading only `Literal` let
 * both credential paths be bypassed by changing one character.
 *
 * An *interpolated* template stays `undefined`: its value is decided at
 * runtime, so there is no secret in the file.
 */
export function staticStringValue(node: TSESTree.Node): string | undefined {
  if (node.type === AST_NODE_TYPES.Literal) {
    return typeof node.value === 'string' ? node.value : undefined;
  }
  if (
    node.type === AST_NODE_TYPES.TemplateLiteral &&
    node.expressions.length === 0
  ) {
    // `quasis.length === expressions.length + 1`, so with no interpolations
    // there is exactly one quasi.
    //
    // `cooked` is null for an invalid escape, which only a TAGGED template may
    // hold — and the `Literal, TemplateLiteral` visitor below reaches those
    // quasis. `raw` is the credential as written, so falling back to it keeps
    // the URL readable instead of knowable-as-nothing.
    const [{ value }] = node.quasis;
    return value.cooked ?? value.raw;
  }
  return undefined;
}

/**
 * A non-empty static string — the only value shape that is a real secret.
 *
 * `process.env.DB_PASSWORD` is the fix, and an interpolated template is a
 * runtime value; neither is reported. An empty string is a driver-specific
 * "no password" sentinel, common in local trust-auth setups, and reporting it
 * teaches people the rule cries wolf.
 */
export function isLiteralSecret(node: TSESTree.Node): boolean {
  const value = staticStringValue(node);
  return value !== undefined && value.length > 0;
}

/**
 * The rule createHardcodedCredentialsRule returns, by a name plugins can reach through
 * `@interlace/eslint-devkit`: a plugin's declarations then refer to this
 * alias instead of to devkit's vendored typescript-eslint types.
 */
export type HardcodedCredentialsRule = TSESLint.RuleModule<
  HardcodedCredentialsMessageIds,
  []
>;

/** Build a CWE-798 rule for one driver's connection surface. */
export function createHardcodedCredentialsRule(
  config: HardcodedCredentialsRuleConfig,
): HardcodedCredentialsRule {
  const connectionKeys = [
    ...DEFAULT_CONNECTION_KEYS,
    ...(config.connectionKeys ?? []),
  ];

  const isConfigShape = configShapeEvidence(config.configShapes ?? []);
  const usesModule = createModuleEvidence({
    packages: config.modules,
    extraEvidence: isConfigShape,
  });
  const importsModule = createModuleEvidence({ packages: config.modules });
  /**
   * Is `node` one of the driver's config-file shapes, or nested inside one?
   *
   * A file the driver owns only through such a shape — an `ormconfig`-style
   * `{ type: 'mysql', entities }` with no `typeorm` import — owns that object
   * and nothing else in it. The app config that holds it usually holds the
   * Redis, SMTP and queue settings too, and `bullRedis: { host, port,
   * password }` is not a database credential.
   */
  const withinConfigShape = (node: TSESTree.Node): boolean => {
    for (let at: TSESTree.Node | undefined = node; at; at = at.parent) {
      if (at.type === AST_NODE_TYPES.ObjectExpression && isConfigShape?.(at))
        return true;
    }
    return false;
  };
  const originOf = createOriginClassifier(config.modules);

  return RuleCreator.withoutDocs<[], HardcodedCredentialsMessageIds>({
    meta: {
      // Shared detection, shared runtimes: oxlint only if every plugin's rule
      // from this factory passes its own suite there.
      interop: { runtimes: ['eslint', 'oxlint'] },
      type: config.meta.type,
      docs: { ...config.meta.docs },
      messages: {
        hardcodedPassword: formatLLMMessage({
          icon: MessageIcons.SECURITY,
          issueName: 'Hardcoded Credentials',
          description:
            'A database password is written as a literal. It is in git history, every fork, and the built image — rotating it means rewriting history, so it never gets rotated.',
          severity: 'CRITICAL',
          // Same source as meta.docs.cwe so the emitted CVSS can never drift
          // from the documented one (security-cvss-docs-consistency.lock).
          cwe: config.meta.docs.cwe,
          owasp: 'A07:2021',
          compliance: ['SOC2', 'PCI-DSS', 'ISO27001', 'NIST-CSF'],
          effort: 'low',
          fix: config.fix,
          documentationLink: config.documentationLink,
        }),
        credentialsInUrl: formatLLMMessage({
          icon: MessageIcons.SECURITY,
          issueName: 'Hardcoded Credentials',
          description:
            'A connection URL embeds a password in its userinfo section, so the secret is committed with the string.',
          severity: 'CRITICAL',
          cwe: config.meta.docs.cwe,
          owasp: 'A07:2021',
          compliance: ['SOC2', 'PCI-DSS', 'ISO27001', 'NIST-CSF'],
          effort: 'low',
          fix: config.urlFix,
          documentationLink: config.documentationLink,
        }),
      },
      schema: [],
    },
    defaultOptions: [],
    createOnce(context) {
      let env: ReturnType<typeof envOf>;
      let ownsFile: boolean;
      let ownsShapeOnly: boolean;
      let reported: WeakSet<TSESTree.Node>;
      let scanned: WeakSet<TSESTree.ObjectExpression>;

      const report = (
        node: TSESTree.Node,
        messageId: HardcodedCredentialsMessageIds,
      ): void => {
        if (reported.has(node)) return;
        reported.add(node);
        context.report({ node, messageId });
      };

      /**
       * Report every literal secret `node` can evaluate to: itself, either
       * arm of a ternary, the fallback of `process.env.X || 'root'`, or the
       * constant it names. One written in another module is reported here.
       */
      const reportSecrets = (node: TSESTree.Node): void => {
        for (const value of possibleValues(valueAt(node, env))) {
          if (!isLiteralSecret(value.node)) continue;
          // Reported where the connection reads it: a constant declared
          // elsewhere is reported at this use, not at its declaration.
          report(
            value.env === env && within(value.node, node) ? value.node : node,
            'hardcodedPassword',
          );
        }
      };

      /** Report a connection URL — literal or followed — that embeds a password. */
      const reportUrl = (node: TSESTree.Node): boolean => {
        for (const value of possibleValues(valueAt(node, env))) {
          const url = urlPrefix(value.node);
          if (
            url === undefined ||
            !urlEmbedsCredentials(url, config.urlSchemes)
          )
            continue;
          report(
            value.env === env && within(value.node, node) ? value.node : node,
            'credentialsInUrl',
          );
          return true;
        }
        return false;
      };

      /** Scan one already-qualified object for credential keys. */
      const scanConfig = (obj: TSESTree.ObjectExpression): void => {
        if (scanned.has(obj)) return;
        scanned.add(obj);
        for (const prop of obj.properties) {
          if (prop.type !== AST_NODE_TYPES.Property) continue;
          const name = propertyKeyName(prop);
          if (name === undefined) continue;

          if (
            CREDENTIAL_KEYS.includes(
              name.toLowerCase() as (typeof CREDENTIAL_KEYS)[number],
            )
          ) {
            reportSecrets(prop.value);
            continue;
          }

          // `connectionString`, `url`, `uri` — or any value carrying a DSN.
          if (reportUrl(prop.value)) continue;

          // Recurse into the driver's nested config containers — Knex
          // `connection: {…}`, Sequelize `replication: { read, write }`,
          // TypeORM `extra: {…}`. Only connection-named keys, so an unrelated
          // nested object is not treated as config.
          if (connectionKeys.includes(name)) {
            for (const value of possibleValues(valueAt(prop.value, env))) {
              if (
                value.env === env &&
                value.node.type === AST_NODE_TYPES.ObjectExpression
              ) {
                scanConfig(value.node);
              }
            }
          }
        }
      };

      return {
        before() {
          // BENCHMARK-CRITERIA §B1: a test pointing at a throwaway local database
          // is not a committed production secret.
          if (isTestFilePath(context.filename)) return false;
          env = envOf(context);
          ownsFile = false;
          /** Owned through a config-file shape alone, with no driver import. */
          ownsShapeOnly = false;
          /**
           * Nodes already reported. A credential can be reached twice — once
           * through its parent config's scan and once from its own visitor.
           */
          reported = new WeakSet<TSESTree.Node>();
          /** Objects already scanned, so a nested config is walked once. */
          scanned = new WeakSet<TSESTree.ObjectExpression>();
          return true;
        },
        Program(program: TSESTree.Program) {
          ownsFile = usesModule(program);
          ownsShapeOnly = ownsFile && !importsModule(program);
        },

        ObjectExpression(node: TSESTree.ObjectExpression) {
          if (!ownsFile) return;
          if (ownsShapeOnly && !withinConfigShape(node)) return;
          if (!looksLikeConnectionConfig(node, connectionKeys)) return;
          if (passedToForeign(node, originOf, env)) return;
          scanConfig(node);
        },

        'CallExpression, NewExpression'(
          node: TSESTree.CallExpression | TSESTree.NewExpression,
        ) {
          if (!ownsFile) return;
          if (originOf(valueAt(node.callee, env)) !== 'ours') return;
          // `mysql.createPool(dsn)` — a DSN bound one statement earlier.
          for (const argument of node.arguments) {
            if (argument.type !== AST_NODE_TYPES.SpreadElement)
              reportUrl(argument);
          }
          // `new Sequelize('db', 'user', 'hunter2', { … })`
          const index = config.positionalPassword;
          if (
            index !== undefined &&
            node.type === AST_NODE_TYPES.NewExpression &&
            node.arguments.length > index
          ) {
            reportSecrets(node.arguments[index]);
          }
        },

        'Literal, TemplateLiteral'(
          node: TSESTree.Literal | TSESTree.TemplateLiteral,
        ) {
          if (!ownsFile) return;
          const value = urlPrefix(node);
          if (value === undefined) return;
          if (!urlEmbedsCredentials(value, config.urlSchemes)) return;
          // A bare DSN constant is not reported where it is declared — it may
          // be a fixture or a doc string. Where a driver reads it, it is.
          if (
            !inConnectionPosition(
              node,
              connectionKeys,
              (callee) => originOf(valueAt(callee, env)) === 'ours',
            )
          ) {
            return;
          }
          report(node, 'credentialsInUrl');
        },
      };
    },
  });
}

/**
 * The text a connection URL starts with: a string literal's value, or the
 * head of a template up to its first hole. `mysql://root:s3cret@${host}/db`
 * still commits the password in the head.
 */
export function urlPrefix(node: TSESTree.Node): string | undefined {
  const value = staticStringValue(node);
  if (value !== undefined) return value;
  if (node.type !== AST_NODE_TYPES.TemplateLiteral) return undefined;
  const [head] = node.quasis;
  return head.value.raw;
}
