import { RuleCreator } from './rule-creator';
/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Shared unscoped-bulk-mutation detector (CWE-284).
 *
 * `deleteMany()`, `.destroy({})`, `db.delete(users)` with no `.where()` —
 * every ORM ships a bulk mutation whose *unscoped* form silently rewrites or
 * destroys the whole table. It is one forgotten clause, it type-checks, and
 * the failure only shows up in production data.
 *
 * The AST work is the same everywhere: find a bulk-mutation sink, then look
 * for evidence that it was scoped. Only two things differ per driver — the
 * sink names, and where the scope evidence lives. Both shapes are checked for
 * every sink, so a driver only has to declare its method names:
 *
 *   - options-object scope — `prisma.user.deleteMany({ where })`,
 *     `User.destroy({ where })`, `repo.delete({ id })`
 *   - builder-chain scope — `db.delete(users).where(...)`,
 *     `knex('users').del().where(...)`,
 *     `qb.createQueryBuilder().delete().where(...)`
 *
 * A driver that never uses chains simply never matches the chain check, so
 * running both costs nothing and keeps the config to a sink list.
 *
 * The rule must stay in a driver-scoped plugin: it keys on driver method
 * names, not language primitives, so it does not belong in the code-agnostic
 * plugins (`secure-coding`, `node-security`, `browser-security`).
 *
 * Deliberately NOT covered: `eslint-plugin-mysql-security` and
 * `-sqlite-security`. Those are raw drivers where the mutation is a SQL
 * string, not an API call — `DELETE FROM t` with no `WHERE` is a different
 * detector (literal-text analysis) and belongs in its own rule.
 */

import { AST_NODE_TYPES } from '../ast-node-types';
import { namesOneOf, propertyName } from '../ast/spellings';
import type { TSESLint, TSESTree } from '../types/estree/utils/index';
import { formatLLMMessage, MessageIcons } from '../messaging';
import { createModuleEvidence } from './module-evidence';
import { isTestFilePath } from './rule-creator';
import { createOriginClassifier, isFunctionNode } from './driver-origin';
import {
  type Env,
  envOf,
  exportedValue,
  follow,
  lookup,
  valueAt,
} from './value-follow';

/** Message ids every rule built by this factory reports. */
export type UnscopedMutationMessageIds =
  | 'unscopedMutation'
  | 'explicitTruncate';

export interface UnscopedMutationRuleConfig {
  /**
   * The rule's own `meta.type` + `meta.docs`, spelled out by the caller.
   *
   * Deliberately NOT derived inside this factory: `scripts/audit-rule-meta-completeness.ts`
   * reads rule metadata by *statically parsing the rule's source file*, so
   * metadata hidden in here is invisible to it — a factory-built rule scores
   * 0% and fails the strict gate. Keeping it at the call site also puts each
   * driver's CWE/CVSS where a reader expects to find it.
   */
  readonly meta: {
    readonly type: 'problem';
    readonly docs: {
      readonly description: string;
      readonly url: string;
      readonly cwe: string;
      readonly cvss: number;
      readonly confidence: 'high' | 'medium' | 'low';
    };
  };
  /** Bulk-mutation sink methods, e.g. `['deleteMany', 'updateMany']`. */
  readonly methods: readonly string[];
  /**
   * Modules whose exports are this driver's handles, e.g. `['drizzle-orm']`.
   * A file that imports none of them is skipped entirely.
   *
   * Method names alone are hopeless discriminators — `delete` and `update` are
   * also `Map.prototype.delete`, `Set.prototype.delete`, and the vocabulary of
   * every store wrapper ever written. Without this gate the Drizzle and Knex
   * instantiations report `map.delete(key)`. Same reasoning as
   * `eslint-plugin-mongodb-security`'s `receiver.ts`.
   */
  readonly modules: readonly string[];
  /**
   * @deprecated Ignored. The receiver was once matched by NAME against this
   * pattern; it is now classified by where it is written (`driver-origin.ts`),
   * so renaming a handle can neither silence nor create a finding. Kept so an
   * existing caller still type-checks.
   */
  readonly receiverPattern?: RegExp;
  /**
   * What a call must look like to be reported when its receiver cannot be
   * traced to the driver (an undeclared name, an untyped parameter, a path
   * alias the linter cannot read). A receiver PROVEN to be the driver's is
   * always enough; one proven to be another library's never is.
   *
   *   - `'model-accessor'` — Prisma's `<client>.<model>.deleteMany()`: a
   *     method read off a property of the receiver.
   *   - `'table-call'` — Knex's `<knex>('users').del()` /
   *     `<knex>.from('users').del()`: the chain starts by naming a table.
   *   - `'table-argument'` — Drizzle's `<db>.delete(users)`: the argument is
   *     a table the driver's schema helpers built.
   *
   * Without one, an untraceable receiver is not reported: `store.delete(key)`
   * and `db.delete(users)` are the same program when neither name resolves.
   */
  readonly distinctiveShape?:
    | 'model-accessor'
    | 'table-call'
    | 'table-argument';
  /**
   * Exported function names that make a module a migration or seed for this
   * driver — Knex's `up` / `down` / `seed`. A full-table backfill inside one
   * is the migration's whole purpose, not a forgotten clause.
   */
  readonly migrationExports?: readonly string[];
  /**
   * What the sink's arguments mean for this driver. The same AST — a lone
   * identifier argument — means opposite things per driver, so it cannot be
   * inferred:
   *
   *   - `'options'` (default) — the arguments may carry the filter
   *     (`deleteMany(opts)`, `destroy({ where })`). An argument that cannot be
   *     read is therefore treated as possible scope, and nothing is reported.
   *   - `'table'` — the argument names the table (`db.delete(users)`,
   *     `knex('users').update(values)`) and never carries a filter, so only
   *     chain scope counts.
   *
   * Reading `db.delete(users)` as `'options'` would suppress the headline
   * Drizzle finding; reading `deleteMany(opts)` as `'table'` would invent a
   * false positive on every dynamic filter.
   */
  readonly argumentRole?: 'options' | 'table';
  /**
   * Only report when an options object is actually present but carries no
   * filter — never on a bare `sink()` with no arguments. Defaults to `false`.
   *
   * Required by ORMs whose instance and static methods share a name.
   * Sequelize's `instance.destroy()` deletes exactly one row and takes no
   * arguments, while `Model.destroy({})` empties the table. Without this,
   * every single-row `instance.destroy()` becomes a false positive — and a
   * plugin that fires on correct code is the one users disable.
   *
   * The cost is a deliberate false negative on `Model.destroy()` written with
   * no arguments, which Sequelize rejects at runtime anyway.
   */
  readonly requireOptionsObject?: boolean;
  /**
   * Top-level option keys that scope a mutation. Defaults to `['where']`.
   * Only DIRECT properties count — a nested `{ data: { where } }` is data,
   * not a filter.
   */
  readonly scopeKeys?: readonly string[];
  /**
   * Chain methods that scope a mutation. Defaults to `['where']`; Knex-style
   * drivers pass their variants (`whereIn`, `whereRaw`, ...).
   */
  readonly scopeMethods?: readonly string[];
  /**
   * Option keys that mean "wipe the table" even though an options object was
   * passed, e.g. Sequelize's `destroy({ truncate: true })`. Reported under
   * `explicitTruncate` because the remediation differs: there is no clause to
   * add, the call itself is the decision.
   */
  readonly truncateKeys?: readonly string[];
  /** Remediation line in the emitted message. */
  readonly fix: string;
  /** Reference link in the emitted message. */
  readonly documentationLink: string;
}

const DEFAULT_SCOPE_KEYS = ['where'] as const;
const DEFAULT_SCOPE_METHODS = ['where'] as const;

/** Property-key name of an object member, or `undefined` for one we cannot read. */
export function propertyKeyName(
  prop: TSESTree.ObjectLiteralElement,
): string | undefined {
  if (prop.type !== AST_NODE_TYPES.Property) return undefined;
  // Computed keys (`{ [k]: v }`) are not statically known — a resolved name
  // is required, never the printed source text.
  if (prop.computed) return undefined;
  if (prop.key.type === AST_NODE_TYPES.Identifier) return prop.key.name;
  if (
    prop.key.type === AST_NODE_TYPES.Literal &&
    typeof prop.key.value === 'string'
  ) {
    return prop.key.value;
  }
  return undefined;
}

/**
 * Does this object literal carry a truthy value under any of `keys`?
 *
 * `truncate: false` is not a truncate, so the value is checked rather than
 * the key's presence.
 */
export function hasTruthyKey(
  obj: TSESTree.ObjectExpression,
  keys: readonly string[],
): boolean {
  return obj.properties.some((prop) => {
    if (prop.type !== AST_NODE_TYPES.Property) return false;
    const name = propertyKeyName(prop);
    if (name === undefined || !keys.includes(name)) return false;
    // Any falsy literal is a disabled flag — `truncate: null` and
    // `truncate: 0` are no more a truncate than `truncate: false`.
    return !(prop.value.type === AST_NODE_TYPES.Literal && !prop.value.value);
  });
}

/**
 * Scope evidence inside the call's arguments, for `argumentRole: 'options'`.
 *
 * Returns `true` when scope is present OR cannot be ruled out. An argument we
 * cannot see into — an identifier, a call, a conditional — is treated as
 * scoped: this rule's value is that a finding is always real, so an
 * unreadable filter is a deliberate false negative rather than a guess.
 *
 * A bare literal (`destroy(1)`) is readable and carries no filter, so it does
 * not suppress.
 */
export function hasArgumentScope(
  args: readonly TSESTree.CallExpressionArgument[],
  scopeKeys: readonly string[],
): boolean {
  return args.some((arg) => {
    if (arg.type === AST_NODE_TYPES.ObjectExpression) {
      return arg.properties.some((prop) => {
        // `{ ...filter }` may carry the where clause; cannot be ruled out.
        if (prop.type === AST_NODE_TYPES.SpreadElement) return true;
        const name = propertyKeyName(prop);
        // A computed or unreadable key may be the scope key.
        if (name === undefined) return true;
        if (!scopeKeys.includes(name)) return false;
        // `where: {}` is not a filter — Prisma and friends read an empty
        // object as "match all", so it deletes the table just like a missing
        // `where` does. The key being present is not enough.
        if (
          prop.type === AST_NODE_TYPES.Property &&
          prop.value.type === AST_NODE_TYPES.ObjectExpression &&
          prop.value.properties.length === 0
        ) {
          return false;
        }
        return true;
      });
    }
    return arg.type !== AST_NODE_TYPES.Literal;
  });
}

/**
 * Every method name called anywhere in the member chain containing `node`.
 *
 * Ascends to the chain root first, so scope written after the sink
 * (`db.delete(users).where(...)`) counts as much as scope written before it
 * (`qb.where(...).delete()`).
 */
export function chainMethodNames(node: TSESTree.CallExpression): Set<string> {
  let root: TSESTree.Node = node;
  // Ascend only while this node IS the chain — the object of a member
  // access, or the callee of a call. A sink used as an *argument* is a
  // different expression and must not inherit that expression's scope.
  for (;;) {
    const parent: TSESTree.Node | undefined = root.parent;
    if (!parent) break;
    if (
      parent.type === AST_NODE_TYPES.MemberExpression &&
      parent.object === root
    ) {
      root = parent;
      continue;
    }
    if (
      parent.type === AST_NODE_TYPES.CallExpression &&
      parent.callee === root
    ) {
      root = parent;
      continue;
    }
    break;
  }

  const names = new Set<string>();
  let cursor: TSESTree.Node = root;
  for (;;) {
    if (cursor.type === AST_NODE_TYPES.CallExpression) {
      cursor = cursor.callee;
      continue;
    }
    if (cursor.type === AST_NODE_TYPES.MemberExpression) {
      // `q.where(…)` and `q['where'](…)` are the same call.
      const name = propertyName(cursor);
      if (name !== null) names.add(name);
      cursor = cursor.object;
      continue;
    }
    break;
  }
  return names;
}

/**
 * Build a CWE-284 rule for the given bulk-mutation sinks.
 *
 * Reports a sink call only when BOTH scope channels come up empty: no
 * readable filter in the arguments, and no scoping method anywhere in its
 * chain.
 */
/**
 * Local binding names introduced by importing any of `modules`.
 *
 * Covers both `import { drizzle } from 'drizzle-orm'` and
 * `const knex = require('knex')`, including the destructured and namespace
 * forms. An empty set means the file does not touch the driver at all.
 */
export function driverBindings(
  program: TSESTree.Program,
  modules: readonly string[],
): Set<string> {
  const names = new Set<string>();
  const isDriver = (source: string): boolean =>
    modules.some((m) => source === m || source.startsWith(`${m}/`));

  for (const stmt of program.body) {
    if (stmt.type === AST_NODE_TYPES.ImportDeclaration) {
      if (typeof stmt.source.value !== 'string' || !isDriver(stmt.source.value))
        continue;
      for (const spec of stmt.specifiers) names.add(spec.local.name);
      continue;
    }
    // `const knex = require('knex')` / `const { drizzle } = require('drizzle-orm')`
    if (stmt.type !== AST_NODE_TYPES.VariableDeclaration) continue;
    for (const decl of stmt.declarations) {
      const init = decl.init;
      if (
        !init ||
        init.type !== AST_NODE_TYPES.CallExpression ||
        init.callee.type !== AST_NODE_TYPES.Identifier ||
        init.callee.name !== 'require'
      ) {
        continue;
      }
      const arg = init.arguments[0];
      if (
        !arg ||
        arg.type !== AST_NODE_TYPES.Literal ||
        typeof arg.value !== 'string' ||
        !isDriver(arg.value)
      ) {
        continue;
      }
      if (decl.id.type === AST_NODE_TYPES.Identifier) names.add(decl.id.name);
      if (decl.id.type === AST_NODE_TYPES.ObjectPattern) {
        for (const prop of decl.id.properties) {
          if (
            prop.type === AST_NODE_TYPES.Property &&
            prop.value.type === AST_NODE_TYPES.Identifier
          ) {
            names.add(prop.value.name);
          }
        }
      }
    }
  }
  return names;
}

/**
 * Name at the base of a receiver chain, or `undefined` when it is not an
 * identifier.
 *
 * `db.delete(users)` → `db`; `prisma.user.deleteMany()` → `prisma`;
 * `this.db.delete(t)` → `db`, since `this` carries no name of its own.
 */
export function receiverBaseName(
  node: TSESTree.MemberExpression,
): string | undefined {
  let cursor: TSESTree.Node = node.object;
  for (;;) {
    if (cursor.type === AST_NODE_TYPES.MemberExpression) {
      // `this.db` — the useful name is the property, not the `this`.
      if (
        cursor.object.type === AST_NODE_TYPES.ThisExpression &&
        !cursor.computed &&
        cursor.property.type === AST_NODE_TYPES.Identifier
      ) {
        return cursor.property.name;
      }
      cursor = cursor.object;
      continue;
    }
    if (cursor.type === AST_NODE_TYPES.CallExpression) {
      cursor = cursor.callee;
      continue;
    }
    return cursor.type === AST_NODE_TYPES.Identifier ? cursor.name : undefined;
  }
}

/**
 * The rule createUnscopedMutationRule returns, by a name plugins can reach through
 * `@interlace/eslint-devkit`: a plugin's declarations then refer to this
 * alias instead of to devkit's vendored typescript-eslint types.
 */
export type UnscopedMutationRule = TSESLint.RuleModule<
  UnscopedMutationMessageIds,
  []
>;

export function createUnscopedMutationRule(
  config: UnscopedMutationRuleConfig,
): UnscopedMutationRule {
  const sinks = new Set(config.methods);
  const scopeKeys = config.scopeKeys ?? DEFAULT_SCOPE_KEYS;
  const scopeMethods = config.scopeMethods ?? DEFAULT_SCOPE_METHODS;
  const truncateKeys = config.truncateKeys ?? [];
  const argumentRole = config.argumentRole ?? 'options';
  const usesModule = createModuleEvidence({ packages: config.modules });
  const originOf = createOriginClassifier(config.modules);

  return RuleCreator.withoutDocs<[], UnscopedMutationMessageIds>({
    meta: {
      // Shared detection, shared runtimes: oxlint only if every plugin's rule
      // from this factory passes its own suite there.
      interop: { runtimes: ['eslint', 'oxlint'] },
      type: config.meta.type,
      // CWE / CVSS surface in @interlace/eslint-formatter (devkit augments
      // RuleMetaDataDocs) and are locked against the emitted message by
      // security-cvss-docs-consistency.lock.test.ts.
      docs: { ...config.meta.docs },
      messages: {
        unscopedMutation: formatLLMMessage({
          icon: MessageIcons.SECURITY,
          issueName: 'Unscoped Bulk Mutation',
          description:
            'Bulk mutation with no filter detected. This rewrites or deletes every row in the table.',
          severity: 'HIGH',
          // Same source as meta.docs.cwe, so the emitted CVSS can never drift
          // from the documented one (security-cvss-docs-consistency.lock).
          cwe: config.meta.docs.cwe,
          owasp: 'A01:2021',
          compliance: ['SOC2', 'NIST-CSF'],
          effort: 'low',
          fix: config.fix,
          documentationLink: config.documentationLink,
        }),
        explicitTruncate: formatLLMMessage({
          icon: MessageIcons.SECURITY,
          issueName: 'Unscoped Bulk Mutation',
          description:
            'Table truncation detected. This ignores any filter and empties the whole table.',
          severity: 'HIGH',
          cwe: config.meta.docs.cwe,
          owasp: 'A01:2021',
          compliance: ['SOC2', 'NIST-CSF'],
          effort: 'low',
          fix: 'Remove the truncate flag and delete by filter, or move the truncation to an explicit maintenance script.',
          documentationLink: config.documentationLink,
        }),
      },
      schema: [],
    },
    defaultOptions: [],
    createOnce(context) {
      let env: Env;
      let ownsFile: boolean;
      let migrations: Set<TSESTree.Node>;

      function hasDistinctiveShape(node: TSESTree.CallExpression): boolean {
        const callee = node.callee as TSESTree.MemberExpression;
        switch (config.distinctiveShape) {
          case 'model-accessor':
            return callee.object.type === AST_NODE_TYPES.MemberExpression;
          case 'table-call':
            return startsWithTable(callee.object);
          case 'table-argument': {
            const [table] = node.arguments;
            return (
              table !== undefined &&
              table.type !== AST_NODE_TYPES.SpreadElement &&
              originOf(valueAt(table, env)) === 'ours'
            );
          }
          default:
            return false;
        }
      }

      return {
        before() {
          // BENCHMARK-CRITERIA §B1: a test's `deleteMany()` teardown is the test
          // working, not a forgotten clause.
          if (isTestFilePath(context.filename)) return false;
          env = envOf(context);
          ownsFile = false;
          migrations = new Set<TSESTree.Node>();
          return true;
        },
        Program(program: TSESTree.Program) {
          ownsFile = usesModule(program);
          migrations = exportedFunctions(
            program,
            config.migrationExports ?? [],
            context,
          );
        },

        CallExpression(node: TSESTree.CallExpression) {
          // `db.delete(t)` and `db['delete'](t)` are the same call.
          if (
            node.callee.type !== AST_NODE_TYPES.MemberExpression ||
            !sinks.has(propertyName(node.callee) ?? '')
          ) {
            return;
          }

          // Where the receiver comes from — never what it is called. A
          // `Map`, a `Set` or another library's client is not a query; a
          // handle traced to the driver is, even through a relative import;
          // an untraceable one needs the call's own shape to vouch for it.
          const origin = originOf(valueAt(node.callee.object, env));
          if (origin === 'foreign') return;
          if (
            origin === 'unknown' &&
            !(ownsFile && hasDistinctiveShape(node))
          ) {
            return;
          }
          if (insideAny(node, migrations)) return;

          // `destroy({ truncate: true })` passes the scope check by having an
          // options object, so it is tested first.
          if (truncateKeys.length > 0) {
            const truncating = node.arguments.some(
              (arg) =>
                arg.type === AST_NODE_TYPES.ObjectExpression &&
                hasTruthyKey(arg, truncateKeys),
            );
            if (truncating) {
              context.report({ node, messageId: 'explicitTruncate' });
              return;
            }
          }

          if (argumentRole === 'options') {
            // Instance-method guard: no options object means this is not the
            // bulk form at all. See `requireOptionsObject`.
            if (
              config.requireOptionsObject === true &&
              !node.arguments.some(
                (arg) => arg.type === AST_NODE_TYPES.ObjectExpression,
              )
            ) {
              return;
            }
            if (hasArgumentScope(node.arguments, scopeKeys)) return;
          }

          const chained = chainMethodNames(node);
          if (scopeMethods.some((name) => chained.has(name))) return;
          // `const q = knex('t'); if (id) q.where({ id }); await q.del();` —
          // the builder is scoped, or handed to a helper that may scope it,
          // somewhere other than this chain.
          if (scopedElsewhere(node, scopeMethods, env)) return;

          context.report({ node, messageId: 'unscopedMutation' });
        },
      };
    },
  });
}

/** Knex chain starters that name the table: `knex('t')`, `knex.from('t')`. */
const TABLE_STARTERS: ReadonlySet<string> = new Set([
  'table',
  'from',
  'into',
  'queryBuilder',
  'withSchema',
]);

/** Does this receiver chain begin by naming a table (`x('t')`, `x.from('t')`)? */
export function startsWithTable(receiver: TSESTree.Node): boolean {
  let cursor: TSESTree.Node = receiver;
  for (;;) {
    if (cursor.type === AST_NODE_TYPES.CallExpression) {
      if (cursor.callee.type !== AST_NODE_TYPES.MemberExpression) return true;
      if (TABLE_STARTERS.has(propertyName(cursor.callee) ?? '')) return true;
      cursor = cursor.callee.object;
      continue;
    }
    if (cursor.type === AST_NODE_TYPES.MemberExpression) {
      cursor = cursor.object;
      continue;
    }
    return false;
  }
}

/** Is `node` inside any of `functions`? */
export function insideAny(
  node: TSESTree.Node,
  functions: ReadonlySet<TSESTree.Node>,
): boolean {
  for (let n = node.parent; n; n = n.parent) {
    if (functions.has(n)) return true;
  }
  return false;
}

/**
 * The functions this module exports under any of `names` — ESM, CommonJS,
 * `module.exports = { up, down }` — resolved through the same export reader
 * the cross-file walk uses.
 */
export function exportedFunctions(
  program: TSESTree.Program,
  names: readonly string[],
  context: {
    readonly physicalFilename: string;
    readonly languageOptions?: { readonly parser?: unknown };
    readonly sourceCode: {
      readonly scopeManager: TSESLint.Scope.ScopeManager | null;
    };
  },
): Set<TSESTree.Node> {
  const found = new Set<TSESTree.Node>();
  const scopeManager = context.sourceCode.scopeManager;
  if (names.length === 0 || scopeManager === null) return found;
  const module = {
    file: context.physicalFilename,
    ast: program,
    scopeManager,
  };
  for (const name of names) {
    const exported = exportedValue(
      module,
      name,
      context.languageOptions?.parser,
    );
    if (exported === null) continue;
    const target = follow(exported);
    if (isFunctionNode(target.node)) found.add(target.node);
  }
  return found;
}

/**
 * Is the builder this sink returns stored in a binding and scoped through it
 * later — `const q = db.delete(t); return q.where(…)`?
 */
function heldThenScoped(
  node: TSESTree.CallExpression,
  scopeMethods: readonly string[],
  env: Env,
): boolean {
  let top: TSESTree.Node = node;
  while (
    (top.parent?.type === AST_NODE_TYPES.MemberExpression &&
      top.parent.object === top) ||
    (top.parent?.type === AST_NODE_TYPES.CallExpression &&
      top.parent.callee === top)
  ) {
    top = top.parent;
  }
  // The chain can only be a declarator's `init`: its `id` is a pattern.
  const declarator = top.parent;
  if (
    declarator?.type !== AST_NODE_TYPES.VariableDeclarator ||
    declarator.id.type !== AST_NODE_TYPES.Identifier
  ) {
    return false;
  }
  // A declared name always resolves in its own scope.
  const variable = lookup(declarator.id.name, env.scopeOf(declarator.id))!;
  return variable.references.some((reference) => {
    const use = reference.identifier.parent;
    if (use.type === AST_NODE_TYPES.MemberExpression)
      return namesOneOf(propertyName(use), scopeMethods);
    // Handed to a helper that may scope it, as in `scopedElsewhere`.
    return (
      (use.type === AST_NODE_TYPES.CallExpression ||
        use.type === AST_NODE_TYPES.NewExpression) &&
      use.arguments.some((argument) => argument === reference.identifier)
    );
  });
}

/**
 * Is the builder this chain starts from scoped by another statement — a
 * `.where…()` on the same binding, or the binding handed to a function that
 * may add one?
 */
export function scopedElsewhere(
  node: TSESTree.CallExpression,
  scopeMethods: readonly string[],
  env: Env,
): boolean {
  let root: TSESTree.Node = node.callee;
  while (
    root.type === AST_NODE_TYPES.MemberExpression ||
    root.type === AST_NODE_TYPES.CallExpression
  ) {
    root =
      root.type === AST_NODE_TYPES.MemberExpression ? root.object : root.callee;
  }
  if (heldThenScoped(node, scopeMethods, env)) return true;
  if (root.type !== AST_NODE_TYPES.Identifier) return false;
  const variable = lookup(root.name, env.scopeOf(root));
  if (variable === null || variable.defs[0]?.type !== 'Variable') return false;
  return variable.references.some((reference) => {
    const use = reference.identifier.parent;
    if (
      use?.type === AST_NODE_TYPES.MemberExpression &&
      use.object === reference.identifier
    ) {
      return scopeMethods.includes(propertyName(use) ?? '');
    }
    return (
      (use?.type === AST_NODE_TYPES.CallExpression ||
        use?.type === AST_NODE_TYPES.NewExpression) &&
      use.arguments.some((argument) => argument === reference.identifier)
    );
  });
}
