/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-guards
 * Requires @UseGuards decorator on controllers or route handlers
 * CWE-306: Missing Authentication for Critical Function
 * CWE-862: Missing Authorization (when a required guard is absent but others run)
 *
 * @see https://cwe.mitre.org/data/definitions/306.html
 * @see https://docs.nestjs.com/guards
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  isTestFilePath,
  objectKeyName,
  staticString,
  valueFollow,
} from '@interlace/eslint-devkit';
import {
  decoratorCall,
  HTTP_METHOD_DECORATORS,
  enclosingClass,
  expressionName,
  findDecorator,
  hasDecorator,
  isModuleExport,
  DEFAULT_AUTH_DECORATORS,
  collectImportOrigins,
  isAccessControlDecorator,
  isControllerClass,
  isRouteHandler,
  memberName,
  superClassName,
  type ClassNode,
  routeMethodName,
} from '../../utils/nest-ast';
import { tokenize } from '../../utils/sensitive-names';
import { getProjectContext } from '../../utils/project-context';
import { fileUsesNestjs } from '../../utils/nestjs-evidence';

type MessageIds =
  'missingGuards' | 'emptyGuards' | 'unrunnableGuard' | 'missingRequiredGuard';

/**
 * Prefixes a `@UseGuards` argument this file proves NestJS cannot run. `!`
 * never starts an identifier, so a marked name cannot collide with a real one.
 */
const UNRUNNABLE = '!';

export interface Options {
  /** Allow in test files. Default: true */
  allowInTests?: boolean;
  /** Guards that satisfy the rule. Empty means any guard. Default: [] */
  requiredGuards?: string[];
  /** Allow public endpoints (with @Public decorator). Default: true */
  allowPublicDecorator?: boolean;
  /** Skip rule if global guards are configured in main.ts. Default: false */
  assumeGlobalGuards?: boolean;
  /**
   * Extra decorator names that count as access control, on top of
   * @UseGuards and the well-known wrappers (@Auth, @Authenticated, @Roles...).
   */
  authDecorators?: string[];
  /**
   * Route path segments / handler names that are public by design and must not
   * require a guard. Replaces the default list when provided.
   */
  publicRoutes?: string[];
  /**
   * Scan the project for a guard registered app-wide via `APP_GUARD` or `app.useGlobalGuards()`,
   * and stay quiet when one is found. Default: true.
   *
   * The registration lives in a different file from the route, so a
   * single-file rule cannot see it — this is the cross-file scan that
   * makes the difference between silence and reporting a correctly
   * configured application.
   */
  detectGlobalGuards?: boolean;
}

type RuleOptions = [Options?];

// Decorators that bypass guard requirements
const PUBLIC_DECORATORS = new Set([
  'Public',
  'IsPublic',
  'SkipAuth',
  'AllowAnonymous',
  'Anonymous',
  'NoAuth',
  // @nestjs/terminus marks a liveness/readiness probe, which is public by design.
  'HealthCheck',
]);

// @vocabulary NestJS custom provider API: the keys that name a provider's class
const PROVIDER_CLASS_KEYS: ReadonlySet<string> = new Set([
  'useClass',
  'useExisting',
]);

/** A metadata key that names "this route skips authentication". */
const PUBLIC_METADATA_KEY = /public|skipauth|noauth|anonymous/;

/**
 * The call a decorator factory returns: `() => X`, `() => { return X; }`,
 * `function f() { return X; }`, or the call itself when the constant is bound
 * straight to it (`const Open = SetMetadata('isPublic', true)`).
 */
function factoryResult(init: TSESTree.Node): TSESTree.Node | null {
  if (init.type === AST_NODE_TYPES.CallExpression) return init;
  if (
    init.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
    init.type !== AST_NODE_TYPES.FunctionExpression &&
    init.type !== AST_NODE_TYPES.FunctionDeclaration
  ) {
    return null;
  }
  if (init.body.type !== AST_NODE_TYPES.BlockStatement) return init.body;
  const [only] = init.body.body;
  return init.body.body.length === 1 &&
    only.type === AST_NODE_TYPES.ReturnStatement
    ? only.argument
    : null;
}

/**
 * Routes that cannot require authentication, because they are how a caller
 * *obtains* it — or how infrastructure probes the service.
 *
 * Demanding a guard on `POST /auth/login` is incoherent: nobody can log in if
 * logging in requires being logged in. Measured on the corpus, these accounted
 * for a large share of `require-guards` reports on correct code.
 *
 * The brute-force exposure these endpoints genuinely carry is covered by
 * `require-throttler`, which targets exactly this same set by default. Guards
 * and throttling divide the work: this rule protects private routes, that rule
 * protects public ones.
 */
/**
 * Name tokens that denote an infrastructure probe.
 *
 * Kept separate from DEFAULT_PUBLIC_ROUTES because these are matched against
 * the *handler name* rather than a path segment, and only at a name boundary.
 */
const PROBE_TERMS: ReadonlySet<string> = new Set([
  'health',
  'healthz',
  'healthcheck',
  'liveness',
  'readiness',
  'live',
  'ready',
  'ping',
  'status',
]);

const DEFAULT_PUBLIC_ROUTES = [
  'login',
  'signin',
  'sign-in',
  'logout',
  'signout',
  'sign-out',
  'signup',
  'sign-up',
  'register',
  'registration',
  'refresh',
  'forgot-password',
  'reset-password',
  'forgot',
  'verify',
  'verify-email',
  'confirm',
  'callback',
  'webhook',
  'webhooks',
  'health',
  'healthz',
  'readiness',
  'liveness',
  'ping',
  'public',
  'oauth',
  'sso',
  // An activation link is the same concept as `verify` and `confirm`, which
  // are already here: a one-time URL mailed to someone who is by definition
  // not logged in yet.
  'activate',
  'activation',
  'activate-account',
  // Standards-defined public URLs. A crawler fetches these unauthenticated by
  // definition, so demanding a guard is demanding the endpoint stop working.
  // They are here on the same footing as `health` and `ping`: well-known
  // conventions rather than one application's naming.
  'sitemap',
  'sitemap.xml',
  'robots',
  'robots.txt',
  '.well-known',
];

/**
 * Password recovery, whatever order the words come in.
 *
 * The corpus spells it `reset-password`, `password-reset`,
 * `request-password-reset`, `forgotPassword` and `resetPassword`. Enumerating
 * those is how a name list grows to eight entries and then to eight lists;
 * matching the combination instead costs one predicate and does not grow.
 */
const RECOVERY_VERB: ReadonlySet<string> = new Set([
  'reset',
  'forgot',
  'forgotten',
  'request',
  'recover',
  'recovery',
]);

function isPasswordRecovery(tokens: readonly string[]): boolean {
  return (
    tokens.includes('password') && tokens.some((t) => RECOVERY_VERB.has(t))
  );
}

/**
 * Path tokens that name a privileged area.
 *
 * A project with no authentication system at all is normally a tutorial or a
 * scratch service, and the rule stays silent there (see `hasAuthMechanism`).
 * That silence is wrong for one shape: a controller that *calls itself* admin.
 * Nobody mounts `@Controller('admin')` for a public resource, so the missing
 * guard is the finding, whatever the manifest declares.
 *
 * Deliberately short. `internal`, `management` and `manage` are left out: they
 * are as often a network-level boundary or an actuator-style probe as a
 * privileged API, and this list exists to *add* reports.
 */
const PRIVILEGED_TERMS: ReadonlySet<string> = new Set([
  'admin',
  'admins',
  'administrator',
  'administrators',
  'administration',
  'superadmin',
  'sysadmin',
  'backoffice',
]);

/** Verb suffixes used to tell two handlers on one path apart. */
const HTTP_VERB_SUFFIX: ReadonlySet<string> = new Set([
  'get',
  'post',
  'put',
  'patch',
  'delete',
  'head',
  'options',
]);

/**
 * Names that denote a credential — a header, an environment variable, or a
 * config key.
 *
 * A webhook receiver authenticates by comparing a shared secret or an HMAC
 * signature inside the handler — the mechanism Stripe, GitHub and Stigg all
 * document. There is no guard because there is no NestJS-side identity to
 * establish, and demanding one is wrong. Real instance:
 * `amplication/.../subscription.controller.ts:20` reads
 * `@Headers("stigg-webhooks-secret")` and throws on a mismatch.
 *
 * The name is what carries the intent, and it is the only thing separating a
 * credential check from an environment check. `process.env.CRON_SECRET !== key`
 * authenticates; `process.env.NODE_ENV !== 'production'` is a feature flag, and
 * treating the two alike would let any handler switch this rule off by
 * inspecting its environment.
 */
const CREDENTIAL_NAME =
  /secret|signature|token|authorization|api[-_]?key|hmac|hub-signature|password|credential/i;

/**
 * A guard that limits request rate and authenticates nobody.
 *
 * `@UseGuards(ThrottlerGuard)` on a controller is the most common guard
 * decorator in a NestJS codebase after the auth guard itself, and it grants
 * every caller access. Counting it as access control cleared the controller
 * and silenced the rule on an admin API with nothing but rate limiting. The
 * subclass spelling (`ThrottlerBehindProxyGuard`) carries the same word.
 */
const NON_AUTH_GUARD = /Throttler/i;

/** A route handler awaiting resolution once every class in the file is known. */
interface Pending {
  node: TSESTree.MethodDefinition;
  cls: ClassNode;
  name: string;
}

export const requireGuards = createRule<RuleOptions, MessageIds>({
  name: 'require-guards',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-nestjs-security/docs/rules/require-guards.md',
      description:
        'Requires @UseGuards decorator on controllers or route handlers',
      // CWE-306 (Base, mapping Allowed), not CWE-284. CWE-284 is a Pillar and
      // MITRE marks it Discouraged for real findings — "often misused in
      // low-information vulnerability reports", which is exactly how a
      // security linter loses a reader's trust.
      cwe: 'CWE-306',
      cvss: 7.5,
    },
    messages: {
      missingGuards: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Missing Authorization Guards',
        cwe: 'CWE-306',
        // AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:H/A:N = 7.5, and an unguarded route
        // that only *reads* scores the same 7.5 via C:H/I:N/A:N — so 7.5 holds
        // whichever way the handler goes. 9.8 needs C:H **and** I:H **and**
        // A:H at once, which one missing guard does not produce; claiming it
        // on every finding leaves no room to say when something is worse.
        cvss: 7.5,
        description:
          'Controller/route handler {{name}} lacks @UseGuards for access control',
        severity: 'HIGH',
        fix: 'Add @UseGuards(AuthGuard): @UseGuards(AuthGuard) before the handler',
        documentationLink: 'https://docs.nestjs.com/guards',
      }),
      emptyGuards: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Empty Guard List',
        cwe: 'CWE-306',
        cvss: 7.5,
        description:
          '@UseGuards() on {{name}} declares no guard, so it enforces nothing',
        severity: 'HIGH',
        fix: 'Pass a guard class: @UseGuards(AuthGuard)',
        documentationLink: 'https://docs.nestjs.com/guards',
      }),
      unrunnableGuard: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Guard That Cannot Run',
        cwe: 'CWE-306',
        cvss: 7.5,
        description:
          '{{guard}} on {{name}} has no canActivate NestJS can call: before nest 12.5.0 and 11.2.10 the route serves unguarded, after it NestJS throws',
        severity: 'HIGH',
        fix: 'Pass a class with its own canActivate: call a guard factory (@UseGuards({{guard}}(...))) or bind the concrete guard, not its abstract token',
        documentationLink: 'https://docs.nestjs.com/guards',
      }),
      missingRequiredGuard: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Missing Required Guard',
        // A different weakness from the two above: the route *is* guarded, so
        // authentication is present and only a required policy guard is
        // absent. That is missing authorization (CWE-862), and the attacker
        // needs privileges to reach it — PR:L rather than PR:N.
        cwe: 'CWE-862',
        // AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:N = 6.5
        cvss: 6.5,
        description:
          'Route handler {{name}} is guarded, but none of the required guards ({{required}}) is applied',
        severity: 'MEDIUM',
        fix: 'Add one of the required guards: @UseGuards({{firstRequired}})',
        documentationLink: 'https://docs.nestjs.com/guards',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowInTests: { type: 'boolean', default: true },
          detectGlobalGuards: {
            type: 'boolean',
            default: true,
            description: 'Look for globally registered guards before reporting',
          },
          requiredGuards: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description: 'Guard names that must be present',
          },
          allowPublicDecorator: {
            type: 'boolean',
            default: true,
            description:
              'Treat a `@Public()` decorator as intentionally unguarded',
          },
          assumeGlobalGuards: {
            type: 'boolean',
            default: false,
            description: 'Assume global guards exist even if none are found',
          },
          authDecorators: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description: 'Extra decorator names that count as authentication',
          },
          publicRoutes: {
            type: 'array',
            items: { type: 'string' },
            // No `default` on purpose. ESLint validates options with Ajv in
            // useDefaults mode, so a default here is written into the options
            // object whenever a config supplies one at all — `['error', {}]`
            // would arrive as `publicRoutes: []`, defeating the `??` below and
            // wiping out every built-in public route. Leaving it undefined is
            // what lets an omitted key mean "use the defaults" while an
            // explicit `[]` still means "no public routes".
            description: 'Route paths that may be left unguarded',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      allowInTests: true,
      requiredGuards: [],
      allowPublicDecorator: true,
      assumeGlobalGuards: false,
      detectGlobalGuards: true,
      authDecorators: [],
    },
  ],
  create(context: TSESLint.RuleContext<MessageIds, RuleOptions>, [options]) {
    // Registering no visitors is both the gate and the cheap path: a file
    // that does not use this SDK does no work at all.
    if (!fileUsesNestjs(context.sourceCode.ast)) return {};

    // Merged with `defaultOptions` before `create` runs. `publicRoutes` has no
    // default there on purpose (see its schema entry).
    const {
      allowInTests,
      allowPublicDecorator,
      assumeGlobalGuards,
      detectGlobalGuards,
      requiredGuards,
      authDecorators,
      publicRoutes,
    } = options as Required<Omit<Options, 'publicRoutes'>> &
      Pick<Options, 'publicRoutes'>;

    const publicSet = new Set(
      (publicRoutes ?? DEFAULT_PUBLIC_ROUTES).map((r) =>
        r.toLowerCase().split('/').filter(Boolean).join('/'),
      ),
    );

    const origins = collectImportOrigins(context.sourceCode.ast);

    // Top-level `const KEY = 'literal'`, so `SetMetadata(IS_PUBLIC_KEY, true)`
    // can be read when the key is a constant of this file.
    const stringConstants = new Map<string, string>();
    /** Decorators this file builds as `SetMetadata(<public key>, true)`. */
    const localPublicMarkers = new Set<string>();
    const topLevel = context.sourceCode.ast.body.map(
      (stmt) =>
        (stmt.type === AST_NODE_TYPES.ExportNamedDeclaration
          ? stmt.declaration
          : stmt) ?? stmt,
    );
    const topLevelBindings = topLevel.flatMap((stmt) =>
      stmt.type === AST_NODE_TYPES.VariableDeclaration
        ? stmt.declarations.flatMap((d) =>
            d.id.type === AST_NODE_TYPES.Identifier && d.init
              ? [{ name: d.id.name, init: d.init as TSESTree.Node }]
              : [],
          )
        : stmt.type === AST_NODE_TYPES.FunctionDeclaration && stmt.id
          ? [{ name: stmt.id.name, init: stmt as TSESTree.Node }]
          : [],
    );
    for (const { name, init } of topLevelBindings) {
      const value = staticString(init);
      if (value !== null) stringConstants.set(name, value);
    }
    for (const { name, init } of topLevelBindings) {
      const call = factoryResult(init);
      if (
        call?.type !== AST_NODE_TYPES.CallExpression ||
        !isModuleExport(
          call.callee,
          context.sourceCode.getScope(call),
          '@nestjs/common',
          'SetMetadata',
        )
      ) {
        continue;
      }
      const [key, value] = call.arguments;
      const keyText =
        key?.type === AST_NODE_TYPES.Identifier
          ? stringConstants.get(key.name)
          : staticString(key ?? null);
      if (
        keyText !== undefined &&
        keyText !== null &&
        PUBLIC_METADATA_KEY.test(
          keyText.toLowerCase().replace(/[^a-z]/g, ''),
        ) &&
        value?.type === AST_NODE_TYPES.Literal &&
        value.value === true
      ) {
        localPublicMarkers.add(name);
      }
    }
    // `UseGuards` stays in the set: `isAuth` below excludes it explicitly,
    // because its arguments are inspected rather than taken as proof.
    const authNames = new Set([...DEFAULT_AUTH_DECORATORS, ...authDecorators]);

    // Skip entirely if global guards are assumed (configured in main.ts)
    if (assumeGlobalGuards) {
      return {};
    }

    if (allowInTests && isTestFilePath(context.filename)) {
      return {};
    }

    // The registration lives in another file, so this is the only way a
    // single-file rule can know it exists. Without it the rule reports every
    // route of a correctly-configured application.
    const project = detectGlobalGuards ? getProjectContext(context) : null;
    // A global registration proves *a* guard runs, not that it is the one the
    // config demands. With `requiredGuards: ['RolesGuard']`, a global AuthGuard
    // would otherwise clear every route of a requirement it does not satisfy —
    // and the scan reads module text, so it cannot tell which class it found.
    if (project?.hasGlobalAuthGuard && requiredGuards.length === 0) {
      return {};
    }

    // "You forgot a guard here" only means something where guards are the
    // mechanism. A project with no authentication at all has no guard to
    // forget, and reporting each of its routes teaches the reader to disable
    // the rule. 38 of 94 corpus1 findings were NestJS's own tutorial samples.
    //
    // Not absolute: a controller that names itself admin is still reported (see
    // `PRIVILEGED_TERMS`), because there the missing guard is the finding.
    const noAuthMechanism = project !== null && !project.hasAuthMechanism;

    /** Class name -> declaration, so `extends` can be followed within the file. */
    const classesByName = new Map<string, ClassNode>();
    const pending: Pending[] = [];

    /**
     * Guard class names applied by the @UseGuards decorators on a node.
     * Returns null when there is no @UseGuards at all, so callers can tell
     * "unguarded" apart from "@UseGuards() with an empty list".
     */
    function guardNames(
      decorators: TSESTree.Decorator[] | undefined,
    ): string[] | null {
      // typescript-estree always sets `decorators` to an array.
      const wrapped = wrappedGuardNames(decorators as TSESTree.Decorator[]);
      const dec = findDecorator(decorators, 'UseGuards');
      if (!dec) return wrapped;
      const call = decoratorCall(dec);
      // A bare `@UseGuards` reference names no guard.
      if (!call) return wrapped ?? [];
      // `AuthGuard`, `new RolesGuard()`, `AuthGuard('jwt')` and `passport.AuthGuard`
      // all resolve to the guard's own name.
      return [
        ...(wrapped ?? []),
        ...call.arguments.map((arg) =>
          cannotRun(arg)
            ? `${UNRUNNABLE}${(arg as TSESTree.Identifier).name}`
            : expressionName(arg),
        ),
      ];
    }

    /** Top-level function declarations of this file, by name. */
    const functionsByName = new Map(
      topLevel.flatMap((stmt) =>
        stmt.type === AST_NODE_TYPES.FunctionDeclaration && stmt.id
          ? [[stmt.id.name, stmt] as const]
          : [],
      ),
    );

    /**
     * Whether `arg`, a bare name, is bound in this file to something NestJS
     * cannot run as a guard: a function declaration passed uncalled (a guard
     * factory; `new` on it yields the class it returns, not a guard), or a class
     * whose chain, read within this file, declares no concrete `canActivate`
     * (an abstract token). A chain that leaves the file, or a function that
     * returns an object literal, may run, so it is not reported.
     *
     * ponytail: same-file only. Imported bindings need a cross-file read, an
     * open design question in the intent.
     */
    function cannotRun(arg: TSESTree.Node): boolean {
      if (arg.type !== AST_NODE_TYPES.Identifier) return false;
      const fn = functionsByName.get(arg.name);
      if (fn) {
        const results = valueFollow.returnedValues(fn);
        return (
          results !== null &&
          results.every((r) => r.type !== AST_NODE_TYPES.ObjectExpression)
        );
      }
      const seen = new Set<ClassNode>();
      let cls = classesByName.get(arg.name);
      if (!cls) return false;
      while (cls && !seen.has(cls)) {
        seen.add(cls);
        const runs = cls.body.body.some(
          (m) =>
            (m.type === AST_NODE_TYPES.MethodDefinition ||
              m.type === AST_NODE_TYPES.PropertyDefinition) &&
            memberName(m) === 'canActivate',
        );
        if (runs) return false;
        if (!cls.superClass) return true;
        const superName = superClassName(cls);
        cls = superName ? classesByName.get(superName) : undefined;
      }
      // A superclass this file does not declare, or an `extends` cycle.
      return false;
    }

    /**
     * The guards `node`, read where it was written, installs through
     * `UseGuards(...)` or an `applyDecorators(...)` composing one; `null` when
     * it installs none. `env` is the file the node sits in, which for a helper
     * imported from another module is that module, so its own imports decide
     * what `UseGuards` is.
     */
    function guardsInstalledBy(
      start: valueFollow.Value,
      depth = 0,
    ): string[] | null {
      // `const D = applyDecorators(D)` would otherwise never end.
      if (depth > 2) return null;
      const { node, env } = valueFollow.follow(start);
      if (node.type !== AST_NODE_TYPES.CallExpression) return null;
      const scope = env.scopeOf(node);
      if (isModuleExport(node.callee, scope, '@nestjs/common', 'UseGuards')) {
        return node.arguments.map(expressionName);
      }
      if (
        !isModuleExport(node.callee, scope, '@nestjs/common', 'applyDecorators')
      ) {
        return null;
      }
      const found = node.arguments.flatMap((arg) => {
        const inner = guardsInstalledBy(
          valueFollow.valueAt(arg, env),
          depth + 1,
        );
        return inner === null ? [] : [inner];
      });
      return found.length === 0 ? null : found.flat();
    }

    /**
     * Guards applied by a project decorator that wraps `UseGuards`:
     *
     *   export function SuperUser() {
     *     return applyDecorators(UseGuards(JwtAuthGuard, SuperUserGuard));
     *   }
     *
     * The helper is followed to its definition, in this file or across
     * relative imports and `export *` barrels, and read there; its name says
     * nothing. line/abc-user-feedback guards its admin routes with `@SuperUser()`
     * from another file, and every one was reported as unguarded. A helper this
     * cannot reach (a path alias, a package), or one that does not install a
     * guard on every path out of it, is not assumed to guard.
     */
    function wrappedGuardNames(
      decorators: TSESTree.Decorator[],
    ): string[] | null {
      const env = valueFollow.envOf(context);
      const collected: string[] = [];
      let found = false;
      for (const dec of decorators) {
        const call = decoratorCall(dec);
        const callee = call ? call.callee : dec.expression;
        if (callee.type !== AST_NODE_TYPES.Identifier) continue;
        const helper = valueFollow.follow(valueFollow.valueAt(callee, env));
        let installed: string[][] | null;
        if (!call) {
          // `@Guarded` with `export const Guarded = UseGuards(...)`.
          const names = guardsInstalledBy(helper);
          installed = names === null ? null : [names];
        } else {
          const fn = helper.node;
          if (
            fn.type !== AST_NODE_TYPES.FunctionDeclaration &&
            fn.type !== AST_NODE_TYPES.FunctionExpression &&
            fn.type !== AST_NODE_TYPES.ArrowFunctionExpression
          ) {
            continue;
          }
          // Every way out of the helper must install a guard.
          const results = valueFollow.returnedValues(fn);
          if (results === null) continue;
          const perResult = results.map((result) =>
            guardsInstalledBy(valueFollow.valueAt(result, helper.env)),
          );
          installed = perResult.every((names) => names !== null)
            ? (perResult as string[][])
            : null;
        }
        if (installed === null) continue;
        found = true;
        for (const names of installed) collected.push(...names);
      }
      return found ? collected : null;
    }

    /**
     * Guards applied to a class, following `extends` within this file so a
     * controller inheriting `@UseGuards` from a base class is not reported.
     */
    function inheritedGuardNames(cls: ClassNode): string[] | null {
      const seen = new Set<ClassNode>();
      let current: ClassNode | null = cls;
      const collected: string[] = [];
      let found = false;

      while (current && !seen.has(current)) {
        seen.add(current);
        const own = guardNames(current.decorators);
        if (own !== null) {
          found = true;
          for (const name of own) collected.push(name);
        }
        const superName: string | null = superClassName(current);
        current = superName ? (classesByName.get(superName) ?? null) : null;
      }

      return found ? collected : null;
    }

    function hasPublicDecorator(
      decorators: TSESTree.Decorator[] | undefined,
    ): boolean {
      if (!allowPublicDecorator) return false;
      return (
        hasDecorator(decorators, PUBLIC_DECORATORS) ||
        // Only a bare identifier is this file's own marker: `ns.Open` is
        // another module's `Open`, whatever it is called.
        // A route handler or controller always has a decorators array here.
        (decorators as TSESTree.Decorator[]).some((dec) => {
          const target =
            dec.expression.type === AST_NODE_TYPES.CallExpression
              ? dec.expression.callee
              : dec.expression;
          return (
            target.type === AST_NODE_TYPES.Identifier &&
            localPublicMarkers.has(target.name)
          );
        })
      );
    }

    /**
     * Route path segments declared by a decorator.
     *
     * Handles both NestJS forms: `@Controller('auth')` and the options object
     * `@Controller({ path: 'auth', version: '1' })`, which real codebases use
     * whenever they version an API.
     */
    function pathSegments(decorator: TSESTree.Decorator): string[] {
      const call = decoratorCall(decorator);
      const out: string[] = [];
      // A bare `@Controller` reference declares no path.
      if (!call) return out;
      const push = (node: TSESTree.Node | null): void => {
        // `@Controller(['admin', 'staff'])` and `{ path: ['admin'] }` mount one
        // controller at several paths. Every element is a path.
        if (node?.type === AST_NODE_TYPES.ArrayExpression) {
          node.elements.forEach(push);
          return;
        }
        const path = staticString(node);
        if (path !== null) {
          for (const segment of path.toLowerCase().split('/')) {
            if (segment) out.push(segment);
          }
        }
      };
      for (const arg of call.arguments) {
        if (arg.type !== AST_NODE_TYPES.ObjectExpression) {
          push(arg);
          continue;
        }
        for (const prop of arg.properties) {
          if (
            prop.type === AST_NODE_TYPES.Property &&
            objectKeyName(prop) === 'path'
          ) {
            push(prop.value);
          }
        }
      }
      return out;
    }

    /**
     * Whether this route is public by design — the controller prefix, the route
     * path or the handler name names an authentication entry point or a probe.
     */
    function isPublicByDesign(
      node: TSESTree.MethodDefinition,
      cls: ClassNode,
    ): boolean {
      const rawHandler = memberName(node) ?? '';
      const handler = rawHandler.toLowerCase();
      if (publicSet.has(handler)) return true;

      // An auth entry point is rarely named exactly `login`. It is qualified by
      // its provider or transport — `auth0Login`, `githubCallback`,
      // `awsMarketplaceCallback`, `auth0Logout` — and exact matching reported
      // every one of them. Match the trailing token, and the trailing pair
      // joined, so hyphenated terms (`reset-password`) also land.
      //
      // Only the tail counts: `getLoginHistory` reads as a resource listing and
      // stays in scope, while `<qualifier>Login` reads as the entry point
      // itself. Unlike the probe check this is not restricted to GET — a login
      // or a callback is normally a POST.
      // A trailing HTTP verb disambiguates two handlers on one path
      // (`auth0Callback` / `auth0CallbackPost`); it says nothing about what the
      // route is, so it must not hide the term that does.
      const parts = tokenize(rawHandler).filter(
        (token, index, all) =>
          index < all.length - 1 || !HTTP_VERB_SUFFIX.has(token),
      );
      const last = parts[parts.length - 1];
      const pair = parts.slice(-2).join('-');
      if ((last !== undefined && publicSet.has(last)) || publicSet.has(pair)) {
        return true;
      }
      if (isPasswordRecovery(parts)) return true;

      // A liveness/readiness probe is often only identifiable by its handler
      // name: `@Controller('')` + `@Get()` + `healthCheck()` has no path
      // segment to match, and exact-name matching reported a void-returning
      // probe at CRITICAL. Tokenise the name and accept a probe term at either
      // end — `healthCheck`, `getHealth`, `livenessProbe` all qualify.
      //
      // Bounded deliberately: only the first or last token counts, so
      // `deleteHealthRecord` stays in scope, and only on a read, because a
      // write is never a probe whatever it is called.
      if (routeMethodName(node) === 'Get') {
        // Tokenise the ORIGINAL name: `handler` is already lower-cased, which
        // destroys the camelCase boundaries tokenize() splits on.
        const parts = tokenize(rawHandler);
        const ends = [parts[0], parts[parts.length - 1]].filter(Boolean);
        if (ends.some((t) => PROBE_TERMS.has(t))) return true;
      }

      // Both decorators are guaranteed present: the caller already established
      // this is a route handler on a @Controller class.
      const controllerPath = pathSegments(
        findDecorator(cls.decorators, 'Controller') as TSESTree.Decorator,
      );
      const routePath = pathSegments(
        findDecorator(
          node.decorators,
          HTTP_METHOD_DECORATORS,
        ) as TSESTree.Decorator,
      );
      const segments = [...controllerPath, ...routePath];

      // `@Controller()` + `@Get()` + a handler taking nothing is the route
      // `GET /` — the controller `nest new` writes, kept and never guarded.
      // It names no resource, accepts no input and identifies nothing to
      // authorize. 15 of 32 remaining corpus1 findings were this exact shape,
      // nine of them the same generated file across one monorepo's services.
      //
      // Every clause is load-bearing: a path argument, a parameter or a
      // non-GET method all take it out of this exemption, so a real collection
      // read cannot slip through by being mounted at the root.
      //
      // The test is *no argument*, not *no resolvable segment*. Those are not
      // the same thing: `@Controller(ADMIN_PREFIX)` yields no segments because
      // the path is a constant this rule cannot read, and treating unreadable
      // as absent would exempt every route behind a constant prefix.
      if (
        hasNoPathArgument(
          findDecorator(cls.decorators, 'Controller') as TSESTree.Decorator,
        ) &&
        hasNoPathArgument(
          findDecorator(
            node.decorators,
            HTTP_METHOD_DECORATORS,
          ) as TSESTree.Decorator,
        ) &&
        node.value.params.length === 0 &&
        routeMethodName(node) === 'Get'
      ) {
        return true;
      }
      if (segments.some((seg) => publicSet.has(seg))) return true;

      // `@Post('reset/password')` splits into two segments, and the term the
      // list carries is the hyphenated `reset-password`. Join adjacent
      // segments so the path spelling and the option spelling can meet.
      for (let i = 0; i + 1 < segments.length; i++) {
        if (publicSet.has(`${segments[i]}-${segments[i + 1]}`)) return true;
      }
      // …and the path can spell recovery as one hyphenated segment
      // (`request-password-reset`) or as several.
      return isPasswordRecovery(segments.flatMap((seg) => seg.split('-')));
    }

    /**
     * Whether the controller or the route is mounted under a privileged path.
     * Matched per path segment and per hyphenated token, so `admin`,
     * `admin-panel` and `super-admin` count while `administrative-area-codes`
     * and `badminton` do not.
     */
    function isPrivilegedPath(
      node: TSESTree.MethodDefinition,
      cls: ClassNode,
    ): boolean {
      const segments = [
        ...pathSegments(
          findDecorator(cls.decorators, 'Controller') as TSESTree.Decorator,
        ),
        ...pathSegments(
          findDecorator(
            node.decorators,
            HTTP_METHOD_DECORATORS,
          ) as TSESTree.Decorator,
        ),
      ];
      return segments.some(
        (segment) =>
          PRIVILEGED_TERMS.has(segment.replace(/-/g, '')) ||
          segment.split('-').some((token) => PRIVILEGED_TERMS.has(token)),
      );
    }

    /**
     * Whether an authentication middleware covers this controller.
     *
     * `configure(consumer).apply(AuthMiddleware).forRoutes(...)` authenticates
     * without a single `@UseGuards`, and the registration is in the module
     * file. The match is at controller granularity — which routes of the
     * controller the middleware covers is decided by path patterns this rule
     * cannot line up statically, so it abstains for the controller rather than
     * accusing routes it cannot clear.
     */
    function middlewareProtected(
      node: TSESTree.MethodDefinition,
      cls: ClassNode,
    ): boolean {
      const targets = project?.authMiddlewareTargets;
      if (targets === undefined || targets.size === 0) return false;
      if (cls.id?.name !== undefined && targets.has(cls.id.name)) return true;
      // The prefix can live on either decorator. RealWorld's UserController is
      // `@Controller()` with `@Get('user')` on the handler, so keying only on
      // the controller prefix left its middleware-protected routes reported.
      const prefix =
        pathSegments(
          findDecorator(cls.decorators, 'Controller') as TSESTree.Decorator,
        )[0] ??
        pathSegments(
          findDecorator(
            node.decorators,
            HTTP_METHOD_DECORATORS,
          ) as TSESTree.Decorator,
        )[0];
      return prefix !== undefined && targets.has(prefix);
    }

    /**
     * Whether a route decorator carries no path at all — `@Controller` bare,
     * `@Controller()` or `@Get()`. Both decorators are guaranteed present: the
     * caller already established this is a route handler on a controller.
     */
    function hasNoPathArgument(decorator: TSESTree.Decorator): boolean {
      const call = decoratorCall(decorator);
      if (call === null || call.arguments.length === 0) return true;
      // `@Controller('')` and `@Get('')` mean exactly what the bare forms mean.
      // Two corpus2 boilerplates spell the scaffold that way, and counting an
      // empty string as a path left them reported.
      return call.arguments.every(
        (arg) =>
          arg.type === AST_NODE_TYPES.Literal &&
          typeof arg.value === 'string' &&
          arg.value.replace(/\//g, '') === '',
      );
    }

    /**
     * Whether the handler takes a credential header as a parameter.
     *
     * Presence of the parameter is the evidence. Proving the value is then
     * *compared* would mean following it through the body, and a handler that
     * asks for `@Headers('x-hub-signature')` and ignores it is not a shape that
     * occurs — whereas reporting every signature-verified webhook does.
     */
    function verifiesCredentialHeader(
      node: TSESTree.MethodDefinition,
    ): boolean {
      return node.value.params.some((param) =>
        // Every parameter node in the union carries `decorators`; a route
        // handler is never a constructor, so the parameter-property arm that
        // would make it optional cannot occur here.
        param.decorators.some((decorator) => {
          const call = decoratorCall(decorator);
          if (call === null || expressionName(call.callee) !== 'Headers') {
            return false;
          }
          return call.arguments.some((arg) =>
            CREDENTIAL_NAME.test(staticString(arg) ?? ''),
          );
        }),
      );
    }

    /**
     * Whether the handler compares something against a configured secret.
     *
     * The sibling of `verifiesCredentialHeader`, one step further in: instead of
     * declaring the credential as a `@Headers()` parameter, these handlers take
     * it as a query or route parameter and check it against the environment
     * themselves.
     *
     *     if (this.configService.get<string>('FEATURE_TOKEN') !== token) {
     *       this.logger.error('InvalidToken, process aborted');
     *       return false;
     *     }
     *
     * That is amplication's `user.controller.ts:19`, reported as an unguarded
     * route while it authenticates on its first statement. A secret read from
     * `process.env` or a config service, on either side of an equality
     * comparison, is not a value an unauthenticated caller can supply.
     *
     * Narrow on purpose. Only equality against a *secret source* counts —
     * `if (user.role === 'admin')` is authorization on already-trusted data and
     * says nothing about whether the caller was authenticated. Requiring the
     * comparison, rather than a bare `process.env` read, keeps a handler that
     * merely logs `process.env.NODE_ENV` from silencing the rule.
     */
    function comparesAgainstConfiguredSecret(
      node: TSESTree.MethodDefinition,
    ): boolean {
      // Non-null here for the same reason as elsewhere in this file: TypeScript
      // forbids decorators on an overload or abstract signature, so a body-less
      // method is never a route handler.
      const body = node.value.body as TSESTree.BlockStatement;

      /**
       * `process.env.SOME_SECRET`, or `config.get('SOME_SECRET')`.
       *
       * The *name* has to look like a credential, exactly as
       * `verifiesCredentialHeader` requires of the header it reads. Without
       * that, `process.env.NODE_ENV !== 'production'` would silence this rule
       * as effectively as a token check, and any handler could switch its own
       * access control off by looking at its environment.
       */
      const isSecretSource = (expr: TSESTree.Node): boolean => {
        if (expr.type === AST_NODE_TYPES.MemberExpression) {
          return (
            expressionName(expr.object) === 'env' &&
            CREDENTIAL_NAME.test(expressionName(expr))
          );
        }
        if (expr.type !== AST_NODE_TYPES.CallExpression) return false;
        if (expr.callee.type !== AST_NODE_TYPES.MemberExpression) return false;
        // The receiver is usually `this.configService`, a member expression
        // rather than a bare identifier, so match on its property name. Any
        // method counts — `get(key, fallback)` and `getOrThrow(key)` both read
        // the configured value.
        if (!/config/i.test(expressionName(expr.callee.object))) return false;
        return expr.arguments.some((arg) =>
          CREDENTIAL_NAME.test(staticString(arg) ?? ''),
        );
      };

      let found = false;
      const visit = (current: TSESTree.Node): void => {
        if (found) return;
        // Authentication is something the handler does, not something a
        // callback it passes along happens to contain. A comparison inside
        // `.filter(item => item.secret !== process.env.FILTER_TOKEN)` is data
        // processing, and letting it count would hand every handler an easy
        // way to look authenticated.
        if (
          current.type === AST_NODE_TYPES.FunctionExpression ||
          current.type === AST_NODE_TYPES.ArrowFunctionExpression
        ) {
          return;
        }
        if (
          current.type === AST_NODE_TYPES.BinaryExpression &&
          ['===', '!==', '==', '!='].includes(current.operator) &&
          (isSecretSource(current.left) || isSecretSource(current.right))
        ) {
          found = true;
          return;
        }
        for (const key of Object.keys(current) as (keyof TSESTree.Node)[]) {
          if (key === 'parent') continue;
          const value = current[key] as unknown;
          if (Array.isArray(value)) {
            for (const child of value) {
              if (child && typeof child === 'object' && 'type' in child) {
                visit(child as TSESTree.Node);
              }
            }
          } else if (value && typeof value === 'object' && 'type' in value) {
            visit(value as TSESTree.Node);
          }
        }
      };
      visit(body);
      return found;
    }

    /**
     * Provider objects in this file that bind `APP_GUARD`, each as the name of
     * the class it uses (empty for a factory or value, whose guard cannot be
     * read). The project scan reads only module and bootstrap files, so a
     * registration made in a controller's own file was invisible to it.
     */
    const globalGuardClasses: string[] = [];
    function throttles(name: string): boolean {
      return (
        NON_AUTH_GUARD.test(name) ||
        NON_AUTH_GUARD.test(superClassName(classesByName.get(name)) ?? '')
      );
    }

    function registerClass(node: ClassNode): void {
      if (node.id?.name) {
        classesByName.set(node.id.name, node);
      }
    }

    return {
      ClassDeclaration: registerClass,
      ClassExpression: registerClass,

      Property(node: TSESTree.Property) {
        if (
          !detectGlobalGuards ||
          node.parent.type !== AST_NODE_TYPES.ObjectExpression ||
          objectKeyName(node) !== 'provide' ||
          !isModuleExport(
            node.value,
            context.sourceCode.getScope(node),
            '@nestjs/core',
            'APP_GUARD',
          )
        ) {
          return;
        }
        const used = node.parent.properties.find(
          (prop): prop is TSESTree.Property =>
            prop.type === AST_NODE_TYPES.Property &&
            PROVIDER_CLASS_KEYS.has(objectKeyName(prop) ?? ''),
        );
        globalGuardClasses.push(
          used?.value.type === AST_NODE_TYPES.Identifier ? used.value.name : '',
        );
      },

      MethodDefinition(node: TSESTree.MethodDefinition) {
        const cls = enclosingClass(node);
        if (!cls || !isControllerClass(cls)) return;
        if (!isRouteHandler(node)) return;
        if (hasPublicDecorator(node.decorators)) return;
        if (hasPublicDecorator(cls.decorators)) return;
        if (middlewareProtected(node, cls)) return;
        if (verifiesCredentialHeader(node)) return;
        if (comparesAgainstConfiguredSecret(node)) return;
        // A project with no authentication system abstains, except for a route
        // that names a privileged area.
        if (noAuthMechanism && !isPrivilegedPath(node, cls)) return;

        pending.push({ node, cls, name: memberName(node) ?? '<anonymous>' });
      },

      'Program:exit'() {
        // Same rule as the project-wide registration: a global guard clears
        // the file unless the config demands one specific guard.
        if (
          requiredGuards.length === 0 &&
          globalGuardClasses.some((name) => !throttles(name))
        ) {
          return;
        }
        for (const { node, cls, name } of pending) {
          // A project-specific auth decorator (@Auth, @Authenticated, ...) is
          // access control even though it never mentions @UseGuards.
          // `UseGuards` is deliberately excluded here: it is the one decorator
          // whose *arguments* we inspect, so its presence is a question (which
          // guards? any at all?), not an answer.
          const isAuth = (d: TSESTree.Decorator) =>
            isAccessControlDecorator(d, origins, authNames, true);
          // Both are arrays: a pending entry is only created for a route
          // handler on a @Controller class.
          if (
            (node.decorators as TSESTree.Decorator[]).some(isAuth) ||
            (cls.decorators as TSESTree.Decorator[]).some(isAuth)
          ) {
            continue;
          }

          // Authentication entry points and health probes cannot require auth.
          if (isPublicByDesign(node, cls)) continue;

          const classGuards = inheritedGuardNames(cls);
          const methodGuards = guardNames(node.decorators);

          // No @UseGuards anywhere on the class chain or the method.
          if (classGuards === null && methodGuards === null) {
            context.report({
              node,
              messageId: 'missingGuards',
              data: { name },
            });
            continue;
          }

          const all = [...(classGuards ?? []), ...(methodGuards ?? [])];
          const declared = all.filter((g) => !g.startsWith(UNRUNNABLE));
          const unrunnable = all.find((g) => g.startsWith(UNRUNNABLE));
          // Every guard named is one NestJS cannot run: the route is open.
          if (declared.length === 0 && unrunnable !== undefined) {
            context.report({
              node,
              messageId: 'unrunnableGuard',
              data: { name, guard: unrunnable.slice(UNRUNNABLE.length) },
            });
            continue;
          }
          // An argument this rule cannot name — `@UseGuards(...APP_GUARDS)`,
          // `guards[0]` — may be any guard, the required one included.
          if (declared.includes('')) continue;

          // A throttler runs for everyone and authenticates no one, so it is
          // not the guard this rule asks for — unless the config names it.
          const applied = declared.filter(
            (g) => requiredGuards.includes(g) || !NON_AUTH_GUARD.test(g),
          );

          // @UseGuards() present but naming nothing — enforces nothing.
          if (declared.length === 0) {
            context.report({
              node,
              messageId: 'emptyGuards',
              data: { name },
            });
            continue;
          }

          // Only a throttler: rate limited, and open to everyone. On a
          // privileged path that is an unauthenticated admin API. Anywhere else
          // it is ambiguous, and the throttler is the better evidence: authors
          // put one on a route they know is public and abuse-prone (ghostfolio's
          // passkey sign-in and sign-up carry `CustomThrottlerGuard` and nothing
          // else), so reporting them would add three false positives to the
          // corpus for no true one.
          if (applied.length === 0) {
            if (isPrivilegedPath(node, cls)) {
              context.report({
                node,
                messageId: 'missingGuards',
                data: { name },
              });
            }
            continue;
          }

          // When specific guards are required, a different guard does not count.
          if (
            requiredGuards.length > 0 &&
            !applied.some((g) => requiredGuards.includes(g))
          ) {
            context.report({
              node,
              messageId: 'missingRequiredGuard',
              data: {
                name,
                required: requiredGuards.join(', '),
                firstRequired: requiredGuards[0],
              },
            });
          }
        }
      },
    };
  },
});
