/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Project-level NestJS configuration discovery.
 *
 * NestJS applies guards, pipes, interceptors and rate limiting **globally**
 * through dependency injection:
 *
 * ```ts
 * @Module({ providers: [{ provide: APP_GUARD, useClass: AuthGuard }] })
 * ```
 *
 * or through the bootstrap file (`app.useGlobalPipes(new ValidationPipe())`).
 * Either way the registration lives in a *different file* from the controllers
 * it protects, so a per-file lint rule that only looks at `@UseGuards` reports
 * every route in the application as unprotected.
 *
 * This module answers "does this project register X globally?" by scanning the
 * project's bootstrap and module files once per project root and caching the
 * answer. The scan is deliberately text-based: module files are small, the
 * tokens are unambiguous, and it costs a fraction of a full parse.
 */
import { readdirSync, type Dirent } from 'node:fs';
import type { TSESLint } from '@interlace/eslint-devkit';
import {
  findFileUpward,
  getDirname,
  joinPath,
  readFileSync,
  resolvePath,
} from '@interlace/eslint-devkit';

/** What the project registers application-wide. */
export interface NestProjectContext {
  /** Directory the scan started from (nearest `package.json`, else cwd). */
  root: string;
  /** NestJS DI tokens seen in a `provide:` position anywhere in the project. */
  globalProviders: ReadonlySet<string>;
  /** An authentication/authorization guard is registered app-wide. */
  hasGlobalAuthGuard: boolean;
  /** A pipe (`APP_PIPE` / `useGlobalPipes`) is registered app-wide. */
  hasGlobalValidationPipe: boolean;
  /**
   * A `ThrottlerGuard`, or a class extending it, is bound app-wide.
   *
   * The binding is the fact, not the module import: `ThrottlerModule.forRoot()`
   * only configures limits, and nothing is throttled until the guard runs.
   * Measured on 79 repositories: 21 import the module, and 3 of those bind the
   * guard nowhere — the import alone used to silence `require-throttler` there.
   */
  hasGlobalThrottler: boolean;
  /**
   * Some `MulterModule.register()` sets `limits.fileSize`, or builds its options
   * where this scan cannot read them. Module options are merged under every
   * upload interceptor of that module's controllers.
   */
  hasModuleUploadLimit: boolean;
  /**
   * The project has an authentication system of some kind.
   *
   * A rule that says "this route has no guard" is only useful where guards are
   * the mechanism in use. In a project with no authentication at all — a
   * tutorial sample, a scratch service — every route is unguarded, and saying
   * so 38 times is noise, not a finding. Measured: 38 of 94 `require-guards`
   * reports on corpus1 came from `nest-framework/sample/*`, and only
   * `19-auth-jwt` of the 25 samples declares an auth dependency.
   *
   * Deliberately conservative: false only when we can see a `package.json` AND
   * it declares nothing auth-shaped AND no module file mentions a guard. An
   * unreadable or absent manifest leaves this true, so the rule keeps
   * reporting. Getting this backwards would let the rule switch itself off.
   */
  hasAuthMechanism: boolean;
  /**
   * Controller prefixes and controller class names covered by an authentication
   * middleware, from `configure(consumer).apply(AuthMiddleware).forRoutes(...)`.
   *
   * Middleware is a first-class NestJS auth mechanism and the one the canonical
   * RealWorld implementation uses. It protects routes without a single
   * `@UseGuards` anywhere, so a guard-only rule reports the entire application:
   * 20 of 94 corpus1 findings were RealWorld routes that authenticate this way.
   */
  authMiddlewareTargets: ReadonlySet<string>;
  /**
   * Whether the build that runs the code emits `design:paramtypes`. Without it
   * a `ValidationPipe` with no `expectedType` returns every value unchanged
   * (nest v12.5.0, `warnOnMissingParamtypes`). `no` only when one recognised
   * tool runs the code and its own setting is readable; anything else is
   * `unknown`, which a rule must treat as "do not report".
   */
  emitsDecoratorMetadata: DecoratorMetadata;
}

export type DecoratorMetadata = 'yes' | 'no' | 'unknown';

/** DI tokens worth recording. */
const GLOBAL_PROVIDER_TOKENS = [
  'APP_GUARD',
  'APP_PIPE',
  'APP_INTERCEPTOR',
  'APP_FILTER',
] as const;

/** Files that can hold a global registration. */
const SCANNED_FILE = /(?:^|[.\-/])module\.ts$|^main\.ts$|^bootstrap\.ts$/;

/** Directories never worth walking into. */
const SKIPPED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  'out',
  'coverage',
  'tmp',
  'temp',
  'public',
  'assets',
]);

/** Upper bounds so a stray `root` can never wedge a lint run. */
const MAX_DEPTH = 12;
const MAX_ENTRIES = 20_000;

/**
 * `provide: APP_GUARD` plus the tail of the provider object. The tail is a
 * lookahead so it is not consumed — a `providers: []` array often registers
 * several tokens within 240 characters of each other and consuming the tail
 * would skip past the next `provide:`.
 */
const PROVIDE_RE = new RegExp(
  String.raw`provide\s*:\s*(${GLOBAL_PROVIDER_TOKENS.join('|')})(?=([\s\S]{0,240}))`,
  'g',
);
/** `useClass: X` / `useExisting: X` inside a provider object. */
const USE_CLASS_RE = /use(?:Class|Existing)\s*:\s*([A-Za-z_$][\w$]*)/;
/**
 * A throttling guard, by name. Only consulted when the class itself is out of
 * reach — see `isThrottlerGuard`, which reads what the class extends.
 */
const NON_AUTH_GUARD = /Throttler/i;
/** `app.useGlobalPipes(...)` in the bootstrap file. */
const USE_GLOBAL_PIPES_RE = /useGlobalPipes\s*\(/;
/** `app.useGlobalGuards(` up to the opening paren, in the bootstrap file. */
const USE_GLOBAL_GUARDS_RE = /useGlobalGuards\s*\(/g;
/** A guard named inside a `useGlobalGuards(...)` argument list. */
const GUARD_NAME_RE = /[A-Za-z_$][\w$]*Guard(?![\w$])/g;
/** `MulterModule.register(` / `.registerAsync(`, up to the opening paren. */
const MULTER_MODULE_RE = /MulterModule\s*\.\s*register(Async)?\s*\(/g;
/** `import { A, B as C } from 'x'` and `export { A } from 'x'`. */
const NAMED_FROM_RE =
  /(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g;
/** `export * from './x'`. */
const EXPORT_ALL_RE = /export\s*\*\s*from\s*['"]([^'"]+)['"]/g;
/** How many files a class is followed through before giving up. */
const MAX_HOPS = 6;

/** Dependencies that only exist to authenticate or authorize. */
const AUTH_DEPENDENCY =
  /"(?:@nestjs\/(?:passport|jwt)|passport(?:-[\w-]+)?|@casl\/ability|@auth0\/[\w-]+|next-auth|@clerk\/[\w-]+|jsonwebtoken|@node-saml\/[\w-]+|openid-client|@okta\/[\w-]+|supertokens-node|@supabase\/[\w-]+|firebase-admin|oidc-provider|@fastify\/(?:passport|jwt)|@authenio\/[\w-]+|keycloak-connect|nest-keycloak-connect|@nestjs\/throttler)"/;

/** A hand-rolled auth mechanism visible from a module or bootstrap file. */
const AUTH_IN_MODULE =
  /\b(?:CanActivate|AuthGuard|PassportStrategy|PassportModule|JwtModule|useGlobalGuards|APP_GUARD)\b/;

/**
 * `.apply(X, Y)` in a `configure(consumer)` body. Middleware is applied by
 * class reference, so the arguments are a plain identifier list.
 */
const APPLY_RE = /\.\s*apply\s*\(([^)]*)\)/g;
/**
 * The `.forRoutes(` chained to an `.apply(...)`, matched from the end of that
 * apply (sticky). Only the chained call counts: more than 40 characters in
 * between means we ran past this `.apply()` into an unrelated statement.
 */
const CHAINED_FOR_ROUTES_RE = /[\s\S]{0,40}?\.forRoutes[^(]*\(/y;
/** Middleware whose job is authentication. */
const AUTH_MIDDLEWARE = /(?:^|[a-z])(?:Auth|Jwt|Session|Passport|Token)/;
/** …but these carry an auth-ish word without authenticating anything. */
const NOT_AUTH_MIDDLEWARE = /Logger|Logging|Morgan|Cors|Helmet|Compression/i;
/** A quoted path, or `path: 'x'`, inside a `forRoutes(...)` argument list. */
const ROUTE_PATH_RE = /['"`]([^'"`]+)['"`]/g;
/** A controller passed to `forRoutes` by class reference. */
const ROUTE_CONTROLLER_RE = /\b([A-Z][\w$]*Controller)\b/g;

const CACHE = new Map<string, NestProjectContext>();

/** Drop every cached project scan. Exported for tests. */
export function clearProjectContextCache(): void {
  CACHE.clear();
}

/**
 * Nearest directory containing a `package.json`, walking up from `startDir`.
 * Falls back to `startDir` when the file is never found.
 */
export function findProjectRoot(startDir: string): string {
  const packageJson = findFileUpward('package.json', startDir);
  return packageJson === null ? startDir : getDirname(packageJson);
}

/** Bounds for a single project scan (overridable so tests can reach them). */
export interface ScanLimits {
  maxDepth?: number;
  maxEntries?: number;
}

/** Every bootstrap/module file under `root`, bounded in depth and count. */
function collectConfigFiles(root: string, limits: ScanLimits): string[] {
  const maxDepth = limits.maxDepth ?? MAX_DEPTH;
  const files: string[] = [];
  let budget = limits.maxEntries ?? MAX_ENTRIES;

  const walk = (dir: string, depth: number): void => {
    if (depth > maxDepth || budget <= 0) return;

    let entries: Dirent[];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      /* unreadable directory — nothing to learn from it */
      return;
    }

    for (const entry of entries) {
      if (budget-- <= 0) return;
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRS.has(entry.name) && !entry.name.startsWith('.')) {
          walk(joinPath(dir, entry.name), depth + 1);
        }
      } else if (SCANNED_FILE.test(entry.name)) {
        files.push(joinPath(dir, entry.name));
      }
    }
  };

  walk(root, 0);
  return files;
}

/** Fold one file's source into the accumulating project context. */
function analyzeSource(
  source: string,
  file: string,
  root: string,
  into: MutableContext,
): void {
  PROVIDE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = PROVIDE_RE.exec(source)) !== null) {
    const [, token, tail] = match;
    into.globalProviders.add(token);

    if (token === 'APP_GUARD' || token === 'APP_INTERCEPTOR') {
      const useClass = USE_CLASS_RE.exec(tail)?.[1];
      // What the class extends decides; its name only when the class is out of
      // reach. `ApiRateLimitInterceptor extends ThrottlerGuard`, bound as an
      // interceptor, is a real one that no name pattern finds.
      const throttles =
        useClass !== undefined &&
        (isThrottlerGuard(useClass, source, file, root) ??
          NON_AUTH_GUARD.test(useClass));
      if (throttles) into.hasGlobalThrottler = true;
      // A factory-provided guard has no class name to inspect; assume it
      // authenticates rather than reporting every route in the project.
      else if (token === 'APP_GUARD') into.hasGlobalAuthGuard = true;
    } else if (token === 'APP_PIPE') {
      into.hasGlobalValidationPipe = true;
    }
  }

  if (USE_GLOBAL_PIPES_RE.test(source)) into.hasGlobalValidationPipe = true;
  registerGlobalGuards(source, file, root, into);
  if (registersUploadLimit(source)) into.hasModuleUploadLimit = true;

  if (AUTH_IN_MODULE.test(source)) into.sawAuthInModule = true;
  collectAuthMiddlewareTargets(source, into.authMiddlewareTargets);
}

/**
 * Fold every `app.useGlobalGuards(...)` call into the context.
 *
 * Which guard it registers decides what it protects: `useGlobalGuards(new
 * ThrottlerGuard())` limits request rate and authenticates nobody, and counting
 * it as an auth guard silenced `require-guards` on a project whose every route
 * was open. An argument with no guard-shaped name (`app.get(X)`, a variable
 * called `guards`) is assumed to authenticate, as a factory-provided `APP_GUARD`
 * is.
 */
function registerGlobalGuards(
  source: string,
  file: string,
  root: string,
  into: MutableContext,
): void {
  USE_GLOBAL_GUARDS_RE.lastIndex = 0;
  while (USE_GLOBAL_GUARDS_RE.exec(source) !== null) {
    let depth = 1;
    let end = USE_GLOBAL_GUARDS_RE.lastIndex;
    for (; end < source.length && depth > 0; end++) {
      if (source[end] === '(') depth++;
      else if (source[end] === ')') depth--;
    }
    const names =
      source.slice(USE_GLOBAL_GUARDS_RE.lastIndex, end).match(GUARD_NAME_RE) ??
      [];
    const throttlers = names.filter(
      (name) =>
        isThrottlerGuard(name, source, file, root) ?? NON_AUTH_GUARD.test(name),
    );
    if (throttlers.length > 0) into.hasGlobalThrottler = true;
    if (throttlers.length < names.length || names.length === 0) {
      into.hasGlobalAuthGuard = true;
    }
  }
}

/**
 * Whether a `MulterModule.register()` in this file may bound upload size.
 *
 * `fileSize` anywhere in the call's arguments counts, unless its whole value
 * is `Infinity`, `undefined` or `null`: none of those is a limit. A compound
 * value that merely mentions one (`Infinity === x ? 1048576 : x`) counts. So does a
 * `registerAsync` with no inline `useFactory`: its options come from a class
 * in another file, and assuming they are unlimited would be a guess.
 */
function registersUploadLimit(source: string): boolean {
  MULTER_MODULE_RE.lastIndex = 0;
  let call: RegExpExecArray | null;
  while ((call = MULTER_MODULE_RE.exec(source)) !== null) {
    let depth = 1;
    let end = MULTER_MODULE_RE.lastIndex;
    for (; end < source.length && depth > 0; end++) {
      if (source[end] === '(') depth++;
      else if (source[end] === ')') depth--;
    }
    const args = source.slice(MULTER_MODULE_RE.lastIndex, end);
    // The key — bare, shorthand or quoted — not the word:
    // `destination: './fileSize'` sets no limit.
    if (
      /\bfileSize(?:\s*[,}]|['"]?\s*:(?![\s(]*(?:Infinity|undefined|null)(?:\s+as\s+[\w.]+)?[\s)]*(?:[,}]|$)))/.test(
        args,
      )
    )
      return true;
    if (call[1] !== undefined && !/\buseFactory\b/.test(args)) return true;
  }
  return false;
}

/** The file a project-local specifier names, read; null when there is none. */
function readLocalModule(
  specifier: string,
  fromFile: string,
  root: string,
): { source: string; file: string } | null {
  // `./x` is relative to the importer; `src/x` and `@/x` (the two rootDir
  // spellings NestJS starters use) are relative to the project.
  const base = specifier.startsWith('.')
    ? resolvePath(getDirname(fromFile), specifier)
    : specifier.startsWith('src/')
      ? joinPath(root, specifier)
      : specifier.startsWith('@/')
        ? joinPath(root, 'src', specifier.slice(2))
        : null;
  if (base === null) return null;
  // An ESM project writes the specifier as the file it will be once compiled:
  // `./rate-limit.guard.js` is `rate-limit.guard.ts` on disk.
  const stem = base.replace(/\.js$/, '');
  for (const file of [`${stem}.ts`, joinPath(base, 'index.ts')]) {
    const source = readFileSync(file);
    if (source !== null) return { source, file };
  }
  return null;
}

/**
 * Whether `name`, as bound in `source`, is `ThrottlerGuard` from
 * `@nestjs/throttler` or a class extending it.
 *
 * Follows the class through its declaration, the import that brought it in and
 * barrel re-exports, `MAX_HOPS` files deep. `null` means the answer is somewhere
 * this cannot read — a package, a path alias — and the caller has to fall back.
 */
export function isThrottlerGuard(
  name: string,
  source: string,
  file: string,
  root: string,
  hops = MAX_HOPS,
): boolean | null {
  if (hops === 0) return null;
  const id = name.replace(/\$/g, String.raw`\$`);
  const declared = new RegExp(
    String.raw`class\s+${id}(?![\w$])(?:\s*<[^>{]*>)?(?:\s+extends\s+([\w$]+))?`,
  ).exec(source);
  if (declared !== null) {
    const [, parent] = declared;
    // A class with no parent is not a throttler, whatever it is called.
    return parent === undefined
      ? false
      : isThrottlerGuard(parent, source, file, root, hops - 1);
  }

  for (const [, specifiers, from] of source.matchAll(NAMED_FROM_RE)) {
    for (const specifier of specifiers.split(',')) {
      const [imported, local = imported] = specifier
        .trim()
        .replace(/^type\s+/, '')
        .split(/\s+as\s+/);
      if (local !== name) continue;
      if (from === '@nestjs/throttler') return imported === 'ThrottlerGuard';
      const next = readLocalModule(from, file, root);
      return (
        next &&
        isThrottlerGuard(imported, next.source, next.file, root, hops - 1)
      );
    }
  }

  // Not declared and not named here: a barrel may pass it through.
  for (const [, from] of source.matchAll(EXPORT_ALL_RE)) {
    const next = readLocalModule(from, file, root);
    const answer =
      next && isThrottlerGuard(name, next.source, next.file, root, hops - 1);
    if (answer !== null) return answer;
  }
  return null;
}

/**
 * Read the argument list of the `.forRoutes(...)` that follows `from`.
 *
 * Scanned with a paren counter rather than a regex: `forRoutes` takes object
 * literals (`{path: 'articles/:slug', method: RequestMethod.PUT}`) whose nesting
 * a regex cannot follow, and stopping at the first `)` would truncate the list
 * after its first entry. Empty when no `.forRoutes(...)` is chained: an empty
 * list names no route, which is all the caller needs to know.
 */
function forRoutesArguments(source: string, from: number): string {
  CHAINED_FOR_ROUTES_RE.lastIndex = from;
  if (!CHAINED_FOR_ROUTES_RE.test(source)) return '';
  const rest = source.slice(CHAINED_FOR_ROUTES_RE.lastIndex);
  let depth = 1;
  for (const [i, char] of rest.split('').entries()) {
    if (char === '(') depth++;
    else if (char === ')' && --depth === 0) return rest.slice(0, i);
  }
  return '';
}

/**
 * Route prefixes and controller names protected by an authentication middleware.
 *
 * Only the FIRST path segment is recorded. `forRoutes` paths carry parameters
 * and wildcards (`articles/:slug/comments/:id`) that no static match will line
 * up with a `@Controller` prefix plus a handler path, and a partial match that
 * silently fails is worse than a coarse one that holds: the prefix is what ties
 * the middleware to the controller, and the rule abstains at controller
 * granularity anyway.
 */
function collectAuthMiddlewareTargets(source: string, into: Set<string>): void {
  APPLY_RE.lastIndex = 0;
  let apply: RegExpExecArray | null;
  while ((apply = APPLY_RE.exec(source)) !== null) {
    const middleware = apply[1];
    if (!AUTH_MIDDLEWARE.test(middleware)) continue;
    if (NOT_AUTH_MIDDLEWARE.test(middleware)) continue;

    const args = forRoutesArguments(source, APPLY_RE.lastIndex);

    ROUTE_PATH_RE.lastIndex = 0;
    let path: RegExpExecArray | null;
    while ((path = ROUTE_PATH_RE.exec(args)) !== null) {
      const first = path[1]
        .toLowerCase()
        .split('/')
        .find((segment) => segment !== '');
      if (first !== undefined && !first.startsWith(':')) into.add(first);
    }

    ROUTE_CONTROLLER_RE.lastIndex = 0;
    let controller: RegExpExecArray | null;
    while ((controller = ROUTE_CONTROLLER_RE.exec(args)) !== null) {
      into.add(controller[1]);
    }
  }
}

/**
 * Whether the project declares a dependency that exists to authenticate.
 *
 * One file read at the root. Absent or unreadable means "cannot tell", which
 * must read as *yes* — see `hasAuthMechanism`.
 */
function manifestDeclaresAuth(root: string): boolean {
  const manifest = readFileSync(joinPath(root, 'package.json'));
  if (manifest === null) return true;
  return AUTH_DEPENDENCY.test(manifest);
}

/** A tool that runs TypeScript, by what it does to decorator metadata. */
type Builder = 'tsc' | 'swc' | 'none';

/** Script words naming each builder. `-b swc` is the Nest CLI's SWC flag. */
const BUILDER_WORDS: ReadonlyArray<readonly [Builder, RegExp]> = [
  ['swc', /(?:^|[\s/])swc\b|(?:-b|--builder)[\s=]+swc\b/],
  ['tsc', /(?:^|[\s/])(?:nest|tsc|ts-node)\b/],
  ['none', /(?:^|[\s/])(?:tsx|esbuild)\b/],
];

/**
 * The builders the `package.json` scripts run; null when unreadable, or when
 * the package does not depend on `@nestjs/core` and so runs no NestJS app
 * (a library's `tsx scripts/build.ts` says nothing about one).
 */
function scriptBuilders(root: string): Set<Builder> | null {
  let manifest: Record<string, unknown>;
  try {
    manifest = JSON.parse(readFileSync(joinPath(root, 'package.json')) ?? '');
  } catch {
    return null;
  }
  const { scripts, dependencies, devDependencies } = manifest;
  if (
    !Object.hasOwn(Object(dependencies), '@nestjs/core') &&
    !Object.hasOwn(Object(devDependencies), '@nestjs/core')
  ) {
    return null;
  }
  if (typeof scripts !== 'object' || scripts === null) return null;
  const found = new Set<Builder>();
  for (const command of Object.values(scripts)) {
    // `tsc --noEmit` type-checks; it does not produce what runs.
    if (typeof command !== 'string' || command.includes('--noEmit')) continue;
    // `nest build -b swc` names both; the flag decides.
    const swc = BUILDER_WORDS[0][1].test(command);
    for (const [builder, words] of BUILDER_WORDS) {
      if (words.test(command) && !(swc && builder === 'tsc')) {
        found.add(builder);
      }
    }
  }
  const nestCli = readFileSync(joinPath(root, 'nest-cli.json'));
  if (nestCli && /"builder"\s*:\s*(?:\{[^}]*)?"swc"/.test(nestCli)) {
    found.delete('tsc');
    found.add('swc');
  }
  return found;
}

/** `"key": true|false` in a JSON(C) file's own text; null when not set. */
function ownFlag(text: string, key: string): boolean | null {
  const match = new RegExp(`"${key}"\\s*:\\s*(true|false)`).exec(text);
  return match === null ? null : match[1] === 'true';
}

/**
 * Whether the code that runs carries `design:paramtypes`. See
 * `NestProjectContext.emitsDecoratorMetadata`.
 */
function decoratorMetadata(root: string): DecoratorMetadata {
  const builders = scriptBuilders(root);
  if (builders === null || builders.size !== 1) return 'unknown';
  const [builder] = builders;
  if (builder === 'none') return 'no';
  // ponytail: `extends` is not followed; the flag set in a base file is unknown.
  const configName = builder === 'swc' ? '.swcrc' : 'tsconfig.json';
  const raw =
    (builder === 'tsc'
      ? readFileSync(joinPath(root, 'tsconfig.build.json'))
      : null) ?? readFileSync(joinPath(root, configName));
  if (raw === null) return 'unknown';
  const text = withoutComments(raw);
  const flag = ownFlag(
    text,
    builder === 'swc' ? 'decoratorMetadata' : 'emitDecoratorMetadata',
  );
  if (flag !== null) return flag ? 'yes' : 'no';
  // SWC's default depends on who calls it (the Nest CLI turns it on); tsc's
  // default is off, unless a base config turns it on.
  if (builder === 'swc' || /"extends"\s*:/.test(text)) return 'unknown';
  return 'no';
}

interface MutableContext {
  globalProviders: Set<string>;
  hasGlobalAuthGuard: boolean;
  hasGlobalValidationPipe: boolean;
  hasGlobalThrottler: boolean;
  hasModuleUploadLimit: boolean;
  /** A module or bootstrap file names a guard, strategy or JWT module. */
  sawAuthInModule: boolean;
  authMiddlewareTargets: Set<string>;
}

/** The bootstrap file, by name: where `app` is created and handed to helpers. */
const BOOTSTRAP_FILE = /(?:^|[\\/])(?:main|bootstrap)\.ts$/;
/** A project-local import: `./setup`, `src/config/app-validation`, `@/setup`. */
const LOCAL_SPECIFIER = /^(?:\.{1,2}\/|src\/|@\/)/;
/** `import <clause> from '<specifier>'`: the clause, then the specifier. */
const IMPORT_FROM_RE = /\bimport\s+([^;'"]+)from\s*['"]([^'"]+)['"]/g;
/** `import '<specifier>'`: a side-effect import, which runs the module. */
const SIDE_EFFECT_IMPORT_RE = /\bimport\s*['"]([^'"]+)['"]/g;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/**
 * The local specifiers whose module `source` runs: side-effect imports, and
 * value imports with a binding the file calls (`setupApp(app)`) or reads a
 * member of (`setup.apply(app)`). `import type` brings in no code, and an
 * import never called does not register anything on this app.
 */
function invokedLocalImports(source: string): string[] {
  const code = withoutComments(source);
  // Calls are read with string text dropped; the specifiers need it kept.
  const calls = withoutComments(source, false);
  const specifiers: string[] = [];
  for (const [, specifier] of code.matchAll(SIDE_EFFECT_IMPORT_RE)) {
    specifiers.push(specifier);
  }
  for (const [, clause, specifier] of code.matchAll(IMPORT_FROM_RE)) {
    const names = importedNames(clause);
    if (names.some((name) => isInvoked(calls, name))) {
      specifiers.push(specifier);
    }
  }
  return specifiers.filter((specifier) => LOCAL_SPECIFIER.test(specifier));
}

/** The local value bindings an import clause creates; none for `import type`. */
function importedNames(clause: string): string[] {
  const text = clause.trim();
  if (/^type\s/.test(text)) return [];
  const names: string[] = [];
  const braceStart = text.indexOf('{');
  const head = braceStart === -1 ? text : text.slice(0, braceStart);
  for (const part of head.split(',')) {
    const name = part.trim().replace(/^\*\s*as\s+/, '');
    if (IDENTIFIER.test(name)) names.push(name);
  }
  if (braceStart !== -1) {
    const body = text.slice(braceStart + 1, text.indexOf('}', braceStart));
    for (const entry of body.split(',')) {
      const words = entry.trim().split(/\s+/);
      if (words[0] === 'type') continue;
      const name = words[words.length - 1];
      if (IDENTIFIER.test(name)) names.push(name);
    }
  }
  return names;
}

/** Is `name` called, or a member of it read, anywhere in `source`? */
function isInvoked(source: string, name: string): boolean {
  const escaped = name.replace(/\$/g, '\\$');
  return new RegExp(`(?<![\\w$.])${escaped}\\s*[(.]`).test(source);
}

/**
 * `source` with its `//` and `/* *\/` comments blanked out. Quotes are skipped
 * whole, so `'http://host'` is not read as a comment opener, and a template
 * literal is skipped up to each `${`, whose code is read like any other (it
 * can hold a comment too). With `keepText` false the text of strings and
 * templates is dropped as well, so `'setupApp(app)'` in a log line is not a
 * call. A regex literal holding a quote can throw this off; the cost is one
 * helper scanned or missed, never a crash.
 */
function withoutComments(source: string, keepText = true): string {
  let out = '';
  let index = 0;
  // One entry per open `${`: the `{` depth inside it, so its `}` is found.
  const templates: number[] = [];
  const copyTemplate = (): void => {
    // `index` is just past a backtick or a `${…}`'s closing brace.
    while (index < source.length && source[index] !== '`') {
      if (source[index] === '$' && source[index + 1] === '{') {
        out += '${';
        index += 2;
        templates.push(0);
        return;
      }
      const step = source[index] === '\\' ? 2 : 1;
      if (keepText) out += source.slice(index, index + step);
      index += step;
    }
    out += source.slice(index, index + 1);
    index += 1;
  };
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '/' && next === '/') {
      const end = source.indexOf('\n', index);
      index = end === -1 ? source.length : end;
      continue;
    }
    if (char === '/' && next === '*') {
      const end = source.indexOf('*/', index + 2);
      index = end === -1 ? source.length : end + 2;
      out += ' ';
      continue;
    }
    if (char === '"' || char === "'") {
      let end = index + 1;
      while (end < source.length && source[end] !== char) {
        end += source[end] === '\\' ? 2 : 1;
      }
      out += keepText ? source.slice(index, end + 1) : char + char;
      index = end + 1;
      continue;
    }
    out += char;
    index += 1;
    if (char === '`') {
      copyTemplate();
    } else if (templates.length > 0 && char === '{') {
      templates[templates.length - 1] += 1;
    } else if (templates.length > 0 && char === '}') {
      if (templates[templates.length - 1] === 0) {
        templates.pop();
        copyTemplate();
      } else {
        templates[templates.length - 1] -= 1;
      }
    }
  }
  return out;
}

/**
 * A pipe registered in a helper the bootstrap file imports.
 *
 * `main.ts` often hands `app` to `setupApp(app)` or `applyGlobalValidation(app)`
 * in `setup.ts` or `config/app-validation.ts`, which no module-or-bootstrap
 * file pattern names. One hop is enough for that shape and keeps the scan
 * bounded: only files `main.ts` imports directly are read.
 */
function registerHelperPipes(
  source: string,
  file: string,
  root: string,
  into: MutableContext,
): void {
  if (into.hasGlobalValidationPipe) return;
  // A commented-out `// setupApp(app);` runs nothing, and a helper whose only
  // `useGlobalPipes` is in a comment registers nothing.
  for (const specifier of invokedLocalImports(source)) {
    const helper = readLocalModule(specifier, file, root);
    if (
      helper &&
      USE_GLOBAL_PIPES_RE.test(withoutComments(helper.source, false))
    ) {
      into.hasGlobalValidationPipe = true;
      return;
    }
  }
}

/** Scan a project root (uncached). */
export function scanProject(
  root: string,
  limits: ScanLimits = {},
): NestProjectContext {
  const accumulator: MutableContext = {
    globalProviders: new Set<string>(),
    hasGlobalAuthGuard: false,
    hasGlobalValidationPipe: false,
    hasGlobalThrottler: false,
    hasModuleUploadLimit: false,
    sawAuthInModule: false,
    authMiddlewareTargets: new Set<string>(),
  };

  for (const file of collectConfigFiles(root, limits)) {
    // An unreadable file reads as empty: nothing to learn from it.
    const source = readFileSync(file) ?? '';
    analyzeSource(source, file, root, accumulator);
    if (BOOTSTRAP_FILE.test(file)) {
      registerHelperPipes(source, file, root, accumulator);
    }
  }

  const { sawAuthInModule, ...context } = accumulator;
  return {
    root,
    ...context,
    // Either signal is enough. The manifest catches the library case; the
    // module scan catches a hand-rolled CanActivate with no dependency to
    // declare. Only the conjunction of both being silent means "no auth here".
    hasAuthMechanism: sawAuthInModule || manifestDeclaresAuth(root),
    emitsDecoratorMetadata: decoratorMetadata(root),
  };
}

/**
 * Project context for the file currently being linted, cached per project root.
 *
 * The cache lives for the lifetime of the ESLint process. A long-running editor
 * session will therefore keep the answer it computed on first lint; re-running
 * ESLint (or restarting the language server) picks up new registrations.
 */
export function getProjectContext(
  context: Pick<
    TSESLint.RuleContext<string, readonly unknown[]>,
    'filename' | 'cwd'
  >,
): NestProjectContext {
  const startDir = getDirname(resolvePath(context.cwd, context.filename));
  const root = findProjectRoot(startDir);

  // Never walk a filesystem root: that is not a project, and the cost is
  // unbounded. Synthetic contexts (unit tests, virtual filenames) land here.
  if (getDirname(root) === root) {
    return {
      root,
      globalProviders: new Set<string>(),
      hasGlobalAuthGuard: false,
      hasGlobalValidationPipe: false,
      hasGlobalThrottler: false,
      hasModuleUploadLimit: false,
      // A synthetic filename is not evidence that a project lacks auth.
      hasAuthMechanism: true,
      authMiddlewareTargets: new Set<string>(),
      emitsDecoratorMetadata: 'unknown',
    };
  }

  const cached = CACHE.get(root);
  if (cached !== undefined) return cached;

  const scanned = scanProject(root);
  CACHE.set(root, scanned);
  return scanned;
}
