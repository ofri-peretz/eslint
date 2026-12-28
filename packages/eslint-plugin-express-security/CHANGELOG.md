# eslint-plugin-express-security

All notable changes to `eslint-plugin-express-security` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 4.7.0

### Minor Changes

- **✨ Feature** — four rules let you replace the local names they read

  A project that calls its request `r` or its app `web` got no report and could not change that. Each list is now an option that replaces the default, and the defaults are unchanged: `appReceiverNames` on `no-exposed-debug-endpoints`, `requestNames` on `no-idor-resource-access`, `responseNames` on `no-missing-security-headers`, and both `requestNames` and `responseNames` on `no-user-controlled-redirect`.

  `no-idor-resource-access` also follows a request reached through a quoted key, such as `ctx['req'].params.id`.

## 4.6.0

### Minor Changes

- **✨ Feature** — Add `no-session-cookies-on-static-assets` (session middleware mounted before the static file middleware) and `session-regeneration` (identity stored on `req.session` without `regenerate()`).

## 4.5.0

### Minor Changes

- **✨ Feature** — Two rules from the sonarjs gap: `require-upload-size-limit` (multer, express-fileupload, busboy or formidable created with no per-file size cap, CWE-770) and `no-x-powered-by-header` (an Express app that never turns off `X-Powered-By`, CWE-200). Both are `warn` in `recommended` and on in `strict`.

## 4.4.6

### Patch Changes

- **🐛 Fix** — `no-exposed-debug-endpoints` no longer reports a `/health` route whose inline handler only sends data written in the source

  `app.get('/api/health', (req, res) => res.json({ status: 'ok' }))` has no way to carry the host, configuration or a stack, so it is not a debug endpoint. The decision is the handler's shape, not the path: a named or imported handler, a middleware before the handler, a variable, spread or template substitution, `process`/`os` reads, or a path that also names `/debug` or `/admin` still report. A `/test` route behind auth middleware is unchanged (the rule does not model middleware).

## 4.4.5

### Patch Changes

- **🐛 Fix** — `require-route-authentication` no longer reports routes behind an inline `app.use((req, res, next) => ...)` guard. An arrow or function middleware that passes its request parameter to an auth-shaped callee (`validateSessionMiddleware(req, res, next)`) now counts as router-wide authentication, decided by the request binding reaching the guard call. A call that does not receive the request does not count.

## 4.4.4

### Patch Changes

- **🐛 Fix** — Fix a `RangeError: Maximum call stack size exceeded` on very large files. `node-security/no-timing-unsafe-compare` walked the AST with `stack.push(...value)`, and `Program.tokens` holds one entry per token, so a file of tens of thousands of lines passed more arguments than the engine allows and aborted the whole ESLint run. Every other `push(...array)` and `Math.max(...array)` on an array that grows with the source (`import-next/exports-last`, `lambda-security/no-error-swallowing`, and the walkers in `node-security`, `secure-coding`, `grpc-security`, `express-security`, `jwt-security`, `nestjs-security`, `react-features` and the devkit) now loops instead. `secure-coding/no-sensitive-data-exposure` also stops reporting a name ending in `ref` (`${tokenRef}` names the environment variable that holds a token, it is not the token).
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.3`

## 4.4.3

### Patch Changes

- **🐛 Fix** — no longer declares `express`, `helmet`, `cors`, `csurf`, `express-rate-limit` as optional `peerDependencies`

  No source file ever imported them; the rules match the library by the import specifier in the linted code, so nothing needs installing. The entries only made npm warn on a version mismatch. The supported ranges are now listed in the README under "Supported library versions". Nothing changes at lint time. If you installed the plugin next to these libraries and relied on npm's peer warning, that warning is gone.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.0`

## 4.4.2

### Patch Changes

- **🐛 Fix** — no-exposed-debug-endpoints skips routes registered only outside production

  A debug route inside `if (process.env.NODE_ENV === 'development')`, `!== 'production'`, either half of an `&&`, or a call to a helper (same file or relative import) that returns one of those is never registered in production. Uptime Kuma mounts its webhook echo routes under `if (isDevEnv())`, and both were reported. The `else` branch, `||`, and helpers whose return the rule cannot read still report. So do an `async` or generator helper, whose Promise or iterator is always truthy, and a `process` that is a local object rather than the Node global.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.3.1`

## 4.4.1

### Patch Changes

- **🐛 Fix** — require-csrf-protection sees lusca's CSRF middleware built inside a wrapper (`lusca.csrf()(req, res, next)`) and `lusca({ csrf: true })` in a route chain
- **🐛 Fix** — False positives and coverage gaps found linting popular Node.js packages and Express/NestJS starters.

  - `no-client-controlled-authorization`: `req.params.userId !== user.id` is not reported when `user` is a never-reassigned parameter, with nothing written below it (directly or through `req.user`), of the callback `passport.authenticate` invokes (its second parameter, the user, not `info`) (inline, or returned by a local factory whose call is passed to it), stored on the same request (`req.user = user`). A parameter of an ordinary function (`check(req, req.body)`), a local copy of client input, a parameter stored on another request, a rewritten parameter, a principal whose properties are overwritten, and a comparison against a second client value still report.
  - `no-exposed-debug-endpoints`: a path segment spelled as a health probe (`health-check`, `healthcheck`, `health_check`, `healthz`) is not a debug endpoint, unless an inline handler reads the global `process`, a `process` or `os` module binding (`res.json(process.env)`). `/health` itself and `/health-check/debug` still report, and an `endpoints` list you configure is matched against the route as written.
  - `require-helmet`: a call that hands the app to a function this file defines, and uses the parameter only as a receiver, is read instead of treated as the app leaving the file. Helmet applied through the parameter counts, and its absence is reported at `express()`. A module that only receives the app (the loader shape) is never reported, because helmet applied by its caller is not provable in the file; imported functions, method calls, a reassigned function declaration, an app reached through `arguments`, and parameters that are passed on, returned, stored or rewritten still count as an escape.

## 4.4.0

### Minor Changes

- **✨ Feature** — `require-express-body-parser-limits` now treats any explicit `limit` as a deliberate choice and reports only a body parser (`json`, `urlencoded`, `raw`, `text`) that sets **no** `limit`. This is a policy change, not a fix: before, the rule did the opposite. An explicit limit above `maxLimit` (5 MB by default) reported, and a parser with no limit did not.

  - The message id changes from `excessiveLimit` to `missingLimit`, and the rule is scored 5.3 (MEDIUM), matching its label.
  - `maxLimit` and `excessiveLimits` are still accepted so existing configs keep loading, and are ignored.
  - Options the rule cannot read (`express.json(opts)`, a spread, a computed key) abstain.
  - The fidelity model for this rule is updated to the new spec in the same change.

### Patch Changes

- **🧹 Chore** — published type declarations no longer import `@typescript-eslint/utils`

  The `TSESTree`, `TSESLint`, `ParserServices` and `JSONSchema4` types now come from declarations devkit ships itself, generated from the same typescript-eslint version. The types are structurally identical, and no runtime code changed.

- **🐛 Fix** — a Fastify, Koa or Hono file is no longer read as Express

  Every rule in the plugin runs only in a file `fileUsesExpress` accepts. Besides an `express` import, it accepts route
  shape: a `(req, res, next)` middleware, a `(req, res)` handler registered against a literal path, or an exported
  `(req, res)` handler. That shape is how a route module that receives `app` from its caller looks, and it is also how a
  Fastify plugin looks: `app.post('/', schema, async (req, res) => …)` inside a `FastifyPluginAsyncZod`. Nine of
  activepieces' Fastify controllers were reported 25 times by `no-missing-csrf-protection` and once by
  `no-missing-security-headers`.

  Route shape no longer counts as evidence in a file that imports Fastify (`fastify`, `fastify-*`, `@fastify/*`), Koa
  (`koa`, `koa-*`, `@koa/*`), Hono, hapi, h3 or Elysia. An explicit `express` import still counts in such a file.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.2.0`

## 4.3.3

### Patch Changes

- **🐛 Fix** — `require-csrf-protection` recognises an app-wide wrapper that hands the request to an imported csrf module. Found linting open-source Node apps.

## 4.3.2

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

## 4.3.1

### Patch Changes

- **🐛 Fix** — `require-csrf-protection` finds the request by its binding, not by its name

  Whether a handler reads a cookie, a session or the `Authorization` header is now decided against the handler's first parameter, whatever it is spelled (`(r, s) => r.cookies.sid`). A local variable that merely happens to be called `req` is no longer taken for the request.

## 4.3.0

### Minor Changes

- **🐛 Fix** — `require-csrf-protection` reads which credential authorises a route; `no-insecure-cookie-options` reads Astro, Qwik City and Next cookie jars

  `require-csrf-protection` stays quiet on a guard registered alone (`app.post('/x', security.denyAll())` handles nothing), on a bearer route (`passport.authenticate('bearer')`, `express-jwt` with its default token source, a handler that reads the `Authorization` header and no cookie), and on `cookie-parser` with nothing else: the parser fills `req.cookies` for any cookie, so it no longer counts as credential evidence by itself (a read of `req.cookies`, `res.cookie` or `req.session`, or a session store, still does). It reports where it used to abstain: a routes module that is handed to its importer (`module.exports = router`, `return router`, `export default router`) and renders documents is read as having the session its mounting module configures. Expect fewer findings on bearer-token apps that mount `cookie-parser` for a language cookie, and new findings on server-rendered routes files whose session lives in the entry file.

  `no-insecure-cookie-options` now also judges `cookies.set(name, value, options)` for credential-named cookies in files that import `astro`, `@builder.io/qwik-city` or `next/headers`, whose jars add no attributes of their own. SvelteKit, Koa and `js-cookie` stay out. Expect new findings in Astro, Qwik City and Next projects.

## 4.2.0

### Minor Changes

- **🐛 Fix** — treat an exported `(req, res)` handler that calls `res.redirect` / `render` / `sendStatus` / `sendFile` as Express evidence

  A controller module defines handlers that a separate routes file registers
  (`module.exports.redirect = function (req, res) { res.redirect(req.query.url) }`), so it has no `express`
  import and no `app.get('/x', …)` of its own, and every rule in the plugin abstained on it, including
  `no-user-controlled-redirect`. The handler is now the evidence: a two-parameter `req`/`res` function that is
  exported (`module.exports`, `exports.x`, or a named ES export) and calls one of those four Express-only
  response methods. Fastify (`request, reply`), Koa (`ctx`), an unexported helper, a `node:http` listener that
  only calls `res.end` / `res.writeHead`, a `res.status().json()` handler and a default export (how a Next.js
  API route is written) still do not open the gate. Expect new findings in files of that shape.

## 4.1.0

### Minor Changes

- **🐛 Fix** — stop abstaining on route modules that receive `app` instead of importing express

  The plugin skips a file unless it shows Express evidence, and a route module that exports
  `(app, db) => { app.get(...) }` imports nothing and uses the two-argument `(req, res)` handler, so
  every rule in the plugin stayed silent on it, `no-user-controlled-redirect` included. A handler
  registered against a literal path with the `(req, res)` pair
  (`app.get('/learn', guard, (req, res) => ...)`) now counts as Express evidence. Fastify
  (`request, reply`), Koa (`ctx`), a bare `node:http` handler and `cache.get('/k', fn)` still do not
  open the gate. Expect new findings in files of that shape.

  `require-route-authentication` now recognises `isLoggedIn` / `loggedIn` / `ensureLoggedIn()` as
  authentication guards. The name has neither `auth` nor `login` in it, so the most common spelling of
  the guard read as no guard at all, which the wider gate would have turned into new false positives.

## 4.0.4

### Patch Changes

- **📚 Docs** — ship an AGENTS.md that tells AI assistants how to enable the plugin and what each preset catches

  Generated from the package's own presets and rules, so it cannot drift. `eslint-plugin-secure-coding`: the README no longer shows `...configs.recommended` spread into an array, which threw "not iterable".

## 4.0.3

### Patch Changes

- **🐛 Fix** — `no-insecure-cookie-options` no longer reports, or crashes the lint run on, a `.cookie()` call with fewer than two arguments, such as a `secrets.cookie()` getter. Express's `res.cookie(name, value[, options])` always takes a name and a value.

## 4.0.2

### Patch Changes

- **📚 Docs** — npm descriptions lead with what people search for

  Each description now opens with the search phrase, such as "ESLint NestJS security rules — …" instead of "ESLint plugin for NestJS security — …". npm search ranks that opening phrase above download counts, so the old wording kept these packages out of the results for searches like "eslint security". The oxlint-plugin-* aliases open the same way, with "Oxlint". No rule or code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.4`

## 4.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.1`

## 4.0.0

### Major Changes

- **💥 Breaking** — requires Node 22.13 or later; Node 18 and 20 are end-of-life

  `engines.node` is now `>=22.13.0` (was `>=18.0.0`). Node 22.13, 24 and 26 are the versions tested. Stay on the previous major if you cannot leave Node 18 or 20 yet.

  ## Migration

  Run your linter on Node 22.13 or later, or pin the previous major until you can:

  ```sh
  # Before: any Node 18+
  node --version   # v20.x
  # After: Node 22.13+ (24 and 26 are also tested)
  nvm install 22 && nvm use 22   # or 24, or 26
  ```

  Nothing in your ESLint or oxlint config changes.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.0`

## 3.3.2

### Patch Changes

- **🐛 Fix** — `require-express-body-parser-limits` reads a quoted or string-subscript `limit` key (`{ 'limit': '50mb' }`, `{ ['limit']: '50mb' }`), which it used to skip, and no longer treats a computed `[limit]` variable key as the option.

## 3.3.1

### Patch Changes

- **🐛 Fix** — Fix false positives and false negatives found by the Quint fidelity models:

  - `cors`, `helmet`, `express-rate-limit`, `body-parser`, `express` and `ApolloServer` are recognised under any imported or required name, including helmet's named exports (`contentSecurityPolicy`, `strictTransportSecurity`) and `import { json } from 'express'`
  - middleware passed in an array (`app.use([helmet()])`, `app.post(path, [requireAuth], handler)`) counts for require-helmet, require-rate-limiting, require-route-authentication and require-csrf-protection
  - `app.route(path).verb(...)` chains are checked by no-express-unsafe-regex-route, no-missing-csrf-protection, require-csrf-protection, require-rate-limiting and require-route-authentication
  - no-missing-csrf-protection honours a global `app.use(csrf())`
  - no-permissive-cors honours `allowedOrigins`
  - no-graphql-introspection-production honours `allowInDevelopment`, reports `introspection: NODE_ENV === 'production'`, and treats `apollo-server-express` as Express evidence
  - no-error-details-in-response reports errors in template literals and concatenations; `allowInDev` exempts only development branches
  - no-exposed-debug-endpoints matches `ignoreFiles` as globs
  - no-missing-security-headers matches header names case-insensitively and reads `res.set({...})`
  - no-user-controlled-redirect checks `res.redirect(status, url)`
  - no-user-controlled-render-locals tracks `const { body } = req`
  - require-case-insensitive-path-guard reports `/^\/admin/.test(req.path)`
  - no-client-controlled-authorization reads `req.get()` / `req.header()`
  - no-host-header-in-links treats `req.hostname` / `req.host` as Host-derived

## 3.3.0

### Minor Changes

- **✨ Feature** — every rule runs natively on oxlint and Vite+, published as `oxlint-plugin-<name>` too

  - **`oxlint-plugin-<name>`**: each plugin now has an oxlint-native twin on npm,
    for installs from oxlint or Vite+ (`lint.jsPlugins: ['oxlint-plugin-<name>']`
    in `vite.config.ts`). It re-exports the same rules under the same
    `<name>/<rule>` IDs, at the same version, and does not install ESLint.
  - **`createOnce`**: 457 of 473 rule definitions are written in oxlint's
    `createOnce` shape, with per-file state reset in `before()`. ESLint runs the
    same rule object through a `create` the devkit derives from it, so ESLint
    behaviour is unchanged: every existing test passes, and oxlint parity on the
    benchmark corpus stays at 100% (3,932 shared findings, none on one engine
    only). The remaining 16 are listed, with reasons, in
    `.agent/create-rule-allowlist.json`.
  - **`meta.interop.runtimes`**: every rule now states where it is known to
    behave identically. `['eslint', 'oxlint']` means its own test suite passes
    on oxlint's RuleTester as well as ESLint's, and the tests enforce that on
    every run; type-aware rules stay `['eslint']`. The ESLint-only rules and the
    reason for each are listed in `docs/oxlint-runtimes.md`.

### Patch Changes

- **🐛 Fix** — ESLint is now an optional peer, so oxlint and Vite+ installs stop pulling it in

  npm 7+ installs a required peer automatically. Every plugin, and the shared
  devkit, declared `eslint` as a required peer, so installing a plugin for
  oxlint or Vite+ installed ESLint as well. Measured 2026-10-25:
  `npm i eslint-plugin-postgresql-security` added 79 packages, eslint@10.13.0
  among them; with the peer skipped it added 2. The peer is now marked
  optional. npm still checks the version range whenever ESLint is installed,
  so ESLint users see no change.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.21.0`

## 3.2.4

### Patch Changes

- **🐛 Fix** — The README logo now links to the plugin's own documentation.

  Every plugin README opens with the Interlace logo, and it linked to the
  site root — so the most obvious thing to click on the npm page dropped
  the reader on a landing page and left them looking for the plugin they
  were already reading about. Both the header and footer logos now point
  at that plugin's docs page.

  The oxlint and ESLint logos still link to oxc.rs and eslint.org, which
  is where those belong.

  No rule behaviour changes.

## 3.2.3

### Patch Changes

- **🐛 Fix** — `res['send'](err['stack'])` leaks the same trace

  Both halves were gated on `property.name` — the response method and the error
  field — so a subscripted send of a subscripted stack went unreported. Two
  tests had pinned it, one as a "documented false negative", and the rule's own
  documentation told readers `err['stack']` was undetected. The docs now
  describe what is genuinely out of reach: a property named at runtime.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.2`

## 3.2.2

### Patch Changes

- **🐛 Fix** — MIME, helmet, TLS and stream gates read a subscripted member

  `file['type']`, `form['append'](k, file)`, `app['use'](helmet())`,
  `mongoose['connect'](uri)` and `fs['createReadStream'](p)` each do exactly what
  their dotted spellings do. Seven gates across four plugins compared
  `property.name` before asking what the property was.

  `require-tls-connection` had pinned `mongoose['connect'](uri)` as valid on the
  grounds that "methodName is null" — it opens the same connection with no TLS,
  and the rule now offers the same `{ tls: true }` repair it offers the dotted
  form.

- **🐛 Fix** — remaining Express gates resolve a subscripted method

  A member spelled `o['k']` reaches exactly what `o.k` reaches, and these gates
  compared `property.name` before asking what the property was. They now resolve
  through the devkit's `propertyName`, which still abstains on the one shape that
  genuinely cannot be resolved: a key chosen at runtime, whose name is not
  statically known.

- **🐛 Fix** — `process['cwd']()` is the same application root as `process.cwd()`

  `no-static-root-exposure` refused the subscripted spelling of `process.cwd()`
  and `path.join(…)`, so serving the application root went unreported.

- **🐛 Fix** — `app['post']('/auth/token', h)` registers the same unlimited route

  `require-rate-limiting` lowercased `property.name` to find the HTTP verb, so a
  subscripted registration was never checked for a limiter.

- **🐛 Fix** — render, route and request-source gates read a subscripted member

  `res['render']('v', locals)` renders the same template, `req['body']` is the
  same request body, and `app['post']('/x', h)` registers the same unauthenticated
  route. The sanitizer allowlist is a suppression path — missing `esc['clean'](v)`
  there meant reporting a value that had already been cleaned.

  The genuine refusals beside them — `req[body]`, `res[render]`, `app[method]`,
  where the key is chosen at runtime — stay refused.

- **🐛 Fix** — static, trust-proxy and CSRF route gates read a subscripted member

  `express['static']('.')` serves the same directory, `app['set']('trust proxy',
  true)` trusts every hop, and `router['post']('/x', h)` registers the same
  unprotected route.

- **🐛 Fix** — the shared Express evidence utils read a subscripted member

  `req['params'].id` is the same client-supplied id, `res['user']` is the same
  principal, `registry['auth']` names the same middleware, and
  `app['set']('view engine', …)` configures the same renderer. Five gates in
  `app-composition`, `auth-evidence` and the shared `utils/index` compared
  `property.name` before asking what the property was.

  Four tests had pinned the miss, and **two of them were pinning a false
  positive**: `no-idor-resource-access` reported an unscoped lookup on a handler
  that reads `res['user']` — one of them labelled "documented FN" — and
  `require-route-authentication` reported a missing auth check on a route
  guarded by `registry['auth']`, on the grounds that the subscript "names the
  map, not the middleware inside it". It names `auth`.

  The deliberate refusal of `req[config.session.name]` — a key computed from an
  expression, which auth0/express-openid-connect actually writes — is preserved:
  `propertyName` returns null for exactly that shape.

- **🐛 Fix** — `req['query']` is the same request bag as `req.query`

  Gates across this plugin compared `property.name` before asking what the
  property was, so `o['k']` — the notation minifiers and generated clients
  emit — did not reach them. They now resolve through the devkit's
  `propertyName` / `objectKeyName`.

  Five tests had pinned the miss, two of them labelled a "documented false
  negative": `req['query'].password`, `req['headers'].host`, `req['path']`,
  `req['get']('host')` and `obj['send'](…)` all name exactly what their dotted
  spellings name. The runtime-keyed forms — `req.query[key]`,
  `req.headers[name]` — stay pinned as the genuine refusals.

- **🧹 Refactor** — route-method and host-getter reads resolve once instead of casting twice

  `SET.has(propertyName(node) as string)` reaches the right answer for the wrong
  reason. `propertyName` returns `string | null` because `o[k]` names a property
  the AST cannot read, and that is not the same answer as "named, and not one of
  these" — the cast collapses both, and `Set.prototype.has(null)` being false is
  what made it look correct.

  11 sites across 9 files now ask the two questions separately, via
  `namesOneOf` / `memberPropertyName` from the devkit or an explicit `!== null`.

  No rule behaviour changes: this package's test count and coverage are unchanged.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.0`

## 3.2.1

### Patch Changes

- **🐛 Fix** — Add an install-size badge to the README prelude, linking to each package's packagephobia page. npm renders the README from the last publish, so a badge only appears on npmjs.com after a release.

  Install size rather than bundle size: bundlephobia measures a browser bundle,
  and nobody bundles an ESLint plugin into one, so the number would describe no
  real cost. It was also returning `429` for every package, `react` included.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.2`

## 3.2.0

### Minor Changes

- **✨ Feature** — **🐛 Fix** — a template literal is a string, in 82 rules that disagreed

  A rule that matched `require('child_process')` did not match
  ``require(`child_process`)``. A rule that matched `res.headers['x-api-key']`
  did not match ``res.headers[`x-api-key`]``. Nothing about the two spellings
  differs at runtime, and no consumer chose one on purpose — which is exactly
  why the miss was invisible: the rule looked correct in its own tests, because
  its tests were written in the same spelling as its implementation.

  Rules across these plugins now read a static string wherever the value is
  statically known: a plain literal, a template literal with no substitutions,
  and a concatenation of either. The same pass fixed computed member access, so
  `o['foo']` is read wherever `o.foo` was.

  **These rules now report on code they previously stayed quiet on.** That is
  the point — the missed spelling was a false negative, not an exemption — but
  a codebase written with backticks may see new findings on upgrade.

- **✨ Feature** — Express rules agree on what an app receiver is called, and let you say

  `no-permissive-trust-proxy`, `require-rate-limiting` and
  `require-route-authentication` each carried a private guess at the identifier
  holding the Express app, and the three had drifted apart:

      no-permissive-trust-proxy      app server router express
      require-rate-limiting          app router express api apiRouter routes
      require-route-authentication   app router express api

  So `server.set('trust proxy', true)` was reported while `server.post('/login')`
  next to it was not, for no reason a consumer could discover. The three now
  share one list — the union of what they knew — and a new `appReceiverNames`
  option replaces it, because Express creates the object by call and the name it
  is assigned to was always the consumer's.

- **✨ Feature** — **🐛 Fix** — `no-user-controlled-render-locals` reads a request by shape, not by name

  The rule decided what a request and a response were by matching the receiver's
  NAME against `['req', 'request', 'ctx']` and `['res', 'response', 'reply']`.
  Both lists were guesses about your code:

  - A handler written `(inbound, outbound)` matched neither, so the rule was
    **completely silent** on it — `outbound.render('v', inbound.body)` went
    unreported.
  - Any local variable you happened to call `req` matched the first, whether or
    not it had anything to do with a request.

  Both questions are structural now. A request and a response **arrive as
  arguments**, so the receiver has to be a function parameter — whatever it is
  called. What stays hardcoded is Express's own vocabulary: `body`, `query`,
  `params` and `render` are names the framework defines, and they carry a
  `@vocabulary` citation saying so.

  **You may see new findings** in handlers whose parameters are not named
  `req`/`res`, and **fewer** where a local variable shares one of those names.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.0`

## 3.1.3

### Patch Changes

- **🐛 Fix** — point `meta.docs.url` at documentation that exists ([#683](https://github.com/ofri-peretz/eslint/pull/683))

  `meta.docs.url` is what ESLint hands to editors, CLI output and SARIF, so a wrong
  value is a dead "see docs" link in every consumer's IDE. It was wrong for 319 of
  478 rules, all pointing at `packages/eslint-plugin/` — a package that does not
  exist in this repo.

  `withCanonicalDocsUrls` already existed to fix this, but `docsUrlFor` hardcoded
  the `/docs/security/` path segment, so it could not express the nine quality
  plugins and rollout had stalled at three of twenty-six. The category is now
  derived per plugin, and every documented plugin stamps its rules on export.

- **📚 Docs** — eight published rules finally have documentation ([#683](https://github.com/ofri-peretz/eslint/pull/683))

  `analytics-event-naming`, `no-magic-numbers`, `no-raw-cross-property-href` and
  `utm-taxonomy` (conventions), plus `no-user-controlled-redirect` and deprecation
  notices for `no-missing-cors-check` / `no-missing-csrf-protection` /
  `no-missing-security-headers` (express-security) had implementations, README
  rows and exported ids — but no rule docs. Examples are lifted from each rule's
  own test fixtures. README rules tables regenerated.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.2`

## 3.1.2

### Patch Changes

- **🐛 Fix** — Test-file detection now recognises compound directory names. ([#671](https://github.com/ofri-peretz/eslint/pull/671))

  The shared predicate matched exact segments — `test`, `tests`, `spec`, `e2e` —
  and missed the compound names large repositories actually use.
  sentry-javascript keeps its entire suite under `dev-packages/e2e-tests/`,
  `dev-packages/node-integration-tests/` and
  `dev-packages/browser-integration-tests/`, none of which matched.

  A directory segment ending in `-test`, `-tests`, `-spec` or `-specs` is now
  treated as test material. The hyphen is required, so `latest` and `manifest`
  stay production code.

  `require-https-only` and `no-exposed-debug-endpoints` additionally opt out of
  test files entirely. Both judge runtime posture — where bytes go, and what a
  server is configured to expose — and a test application's posture never ships.
  Rules that already expose their own `allowInTests` option were deliberately left
  alone: skipping ahead of them would override a user's explicit
  `allowInTests: false`.

  Measured across four large public repositories, together with the `no-http-urls`
  fix in this release: 671 findings before, 164 after. sentry-javascript alone
  went from 248 to 43.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.1`

## 3.1.1

### Patch Changes

- [#563](https://github.com/ofri-peretz/eslint/pull/563) [`20b22aa`](https://github.com/ofri-peretz/eslint/commit/20b22aab4cf3f49f9c3f72b8235550b55db92fb8) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-xpath-injection` now needs evidence rather than names, and every rule carries a CVSS.

  **`no-xpath-injection`** had a false positive and a false negative in the same rule. It
  reported `const QueryValidateSchema = QueryInputSchema` — a Zod schema in a file with no
  XPath — because the declaration name contained "query" and the initialiser name contained
  "query" and "input". It stayed silent on
  `xpath.select("//user[@id='" + id + "']", doc)` because `id` is not in its taint-name list,
  even though the string is XPath, the sink is proven, and part of the expression is dynamic.
  A declaration must now reach an evaluator, and a proven sink is evidence in its own right.
  Concatenations are also flattened and reported once at the outermost node instead of at
  every nesting level. Measured across 20 open-source projects: 66 findings down to 42.

  **CVSS coverage goes from 80/121 rules to 121/121.** `formatLLMMessage` already enriched
  from `CWE_MAPPING`; the table was missing 30 of the CWEs the rules declare. Lookup now also
  tolerates zero-padded ids (`CWE-020` matches `CWE-20`), and 24 rules whose documented CVSS
  disagreed with the class score now follow the sourced table.

- Updated dependencies [[`20b22aa`](https://github.com/ofri-peretz/eslint/commit/20b22aab4cf3f49f9c3f72b8235550b55db92fb8)]:
  - @interlace/eslint-devkit@1.16.0

## 3.1.0

### Minor Changes

- [#549](https://github.com/ofri-peretz/eslint/pull/549) [`0e9a929`](https://github.com/ofri-peretz/eslint/commit/0e9a929f68a214d37e2b7b27f2044195fb228109) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `require-rate-limiting` moves from `warn` to `error` in `recommended`.

  Its findings concentrate in single-purpose demo apps — `express/examples/*` —
  where rate limiting genuinely is not wanted. Those are correct detections, not
  false positives, and the reporting posture is now written down: we report, and
  the consumer scopes. Someone who does not want this in a demo directory disables
  it there, explicitly, where the decision is visible in their config. A path
  exclusion shipped in the preset would be a decision made silently on behalf of
  every consumer, including the ones whose `examples/` directory is production
  code.

  This resolves an inconsistency `.agent/wild-ground-truth.json` had already
  flagged as "the actionable part": `require-helmet`, the same shape with the same
  finding profile, has always been `error` while this sat at `warn`.

  If you were relying on this being a warning, set it back in your config:

  ```js
  rules: { 'express-security/require-rate-limiting': 'warn' }
  ```

## 3.0.0

### Major Changes

- [#548](https://github.com/ofri-peretz/eslint/pull/548) [`d86a8d8`](https://github.com/ofri-peretz/eslint/commit/d86a8d8de3e6fa4c404192365a7aa66c9646233d) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - All eight rules now require an Express app in the file, and one rule stops reporting a non-issue.

  > **Correction (2026-08-13).** The entry published with 3.0.0 said only
  > `addLimit` was removed, and that `missingLimit` still covered the site. That
  > was wrong — **both** messageIds are gone, and the reason is the one below.
  > The package itself is correct; only this description was. No republish: the
  > text is fixed here and ships with the next release.

  **Breaking:** `require-express-body-parser-limits` no longer emits
  `missingLimit` or `addLimit`. It no longer reports a _missing_ limit at all.

  `express.json()` with no options is **not** unbounded. All four parsers —
  `json`, `urlencoded`, `raw`, `text` — ship `limit: '100kb'` by default, in
  Express 4 and 5 alike. The old message ("Missing Body Parser Limit … attackers
  can exhaust server memory") was a claim about a default that does not exist:
  100kb is far below every threshold this rule enforces, so it reported a
  configuration it would have accepted had it been written out. All seven
  findings on the 8-repo corpus were that shape, including
  `app.use(express.urlencoded({ extended: true }))`.

  What remains is `excessiveLimit` — an _explicit_ limit above `maxLimit`, which
  is also the only form an attacker can steer. It now also catches the numeric
  spelling (`limit: 52428800`) that the string-only comparison missed entirely.

  Suppressions naming `missingLimit` or `addLimit` are now unused; delete them.

  Two new internal probes carry the change. `app-composition` answers _"is this
  receiver an Express app, and where is its middleware stack assembled?"_, so
  `no-insecure-cookie-options`, `no-static-root-exposure`, `require-csrf-protection`,
  `require-helmet` and `require-rate-limiting` stop firing on any object that
  happens to own a matching method name. `auth-evidence` does the same for
  `require-route-authentication`, which was reporting routes that are
  authenticated by a router-level or app-level guard it could not see.

  `no-permissive-cors` gained a detection rather than losing one: it now reads an
  exported `CorsOptions` declaration, which is how a real application configures
  CORS, and was a false **negative** before.

### Patch Changes

- Updated dependencies [[`d86a8d8`](https://github.com/ofri-peretz/eslint/commit/d86a8d8de3e6fa4c404192365a7aa66c9646233d)]:
  - @interlace/eslint-devkit@1.14.0

## 2.0.1

### Patch Changes

- [#460](https://github.com/ofri-peretz/eslint/pull/460) [`561997f`](https://github.com/ofri-peretz/eslint/commit/561997f860f1641653258d522dbdb97b506a241f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-user-controlled-redirect` no longer flags the documented safe redirect

  The rule reported `res.redirect(req.query.url)` on sight, with no analysis of
  whether the value had been validated. That meant it fired on the exact pattern
  Express publishes on its "Production Best Practices: Security" page, and that
  the OWASP Unvalidated Redirects cheat sheet recommends:

  ```js
  app.use((req, res) => {
    try {
      if (new URL(req.query.url).host !== 'example.com') {
        return res.status(400).end('Unsupported redirect');
      }
    } catch (e) {
      return res.status(400).end('Invalid url');
    }
    res.redirect(req.query.url); // ← was reported as CWE-601
  });
  ```

  Telling a reader that their documented mitigation is the vulnerability is worse
  than saying nothing: the natural response is to delete the check.

  The rule now recognises an origin allowlist applied to the same user source —
  `new URL(<source>).host` / `.hostname` / `.origin` inside an `if` whose
  consequent returns or throws — and stays quiet. Unguarded redirects still
  report, a guard on a _different_ source still reports, and an origin check that
  does not bail out is still not treated as a guard.

  Guard detection is structural (node-by-node member-path comparison), not text
  comparison of printed source.

- [#529](https://github.com/ofri-peretz/eslint/pull/529) [`0c51db7`](https://github.com/ofri-peretz/eslint/commit/0c51db72a29ab9cf643ed82491db02842a6f9124) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-user-controlled-redirect`: a guard inside a nested function no longer counts as a guard.

  The origin-guard search descended into nested functions, so a check whose `return` exits a
  helper rather than the request handler silenced the rule while validating nothing.

## 2.0.0

### Major Changes

- [#482](https://github.com/ofri-peretz/eslint/pull/482) [`56f5d71`](https://github.com/ofri-peretz/eslint/commit/56f5d71efe293747566a30732489ce40980be097) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Every rule now abstains in files without local Express evidence

  The plugin had no notion of whether a file had Express in it. Measured over
  **107,382 files across 108 repositories**: 5,921 findings, of which **4,450
  (75%) were in files with no Express import** — `no-missing-csrf-protection`
  alone contributed 3,556.

  Every rule now requires local evidence: an import / `require` / dynamic
  `import()` of `express`, **or** a `(req, res, next)` middleware signature.

  The signature arm is deliberately the **three-argument** form only. Two-argument
  `(req, res)` is shared with `node:http`, Next.js API routes and other servers,
  so accepting it would re-import the false positives this change removes. The
  three-argument form with a trailing `next` is the Connect/Express middleware
  contract and essentially nothing else. Error-handling middleware
  `(err, req, res, next)` matches on the tail.

  The import arm alone was not enough: over the 12-repo Express corpus, 68 of 114
  files containing a `(req, res)`-shaped function (60%) import no `express` —
  route modules routinely receive `app` or `router` from their caller.

  After the change the same corpus yields 1,480 findings instead of 5,921, and
  **no recall is lost**: diffed across all 1,003 files that import `express`,
  findings are identical before and after (1,554 → 1,554, zero lost). The 44
  remaining findings outside an `express` import are, by construction, files the
  gate opened on the middleware signature.

  This is a **major** bump: any rule may now stay silent where it previously
  reported.

### Minor Changes

- [#468](https://github.com/ofri-peretz/eslint/pull/468) [`f5a9d0d`](https://github.com/ofri-peretz/eslint/commit/f5a9d0daa384520837dfe619bab9e19cfefec92a) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Three deprecated rules are no longer part of the `recommended` preset:
  `no-missing-cors-check`, `no-missing-csrf-protection` and
  `no-missing-security-headers`.

  All three carry `deprecated: true` and name a replacement that is _already in
  the same preset at `'error'`_ — `no-permissive-cors`, `require-csrf-protection`
  and `require-helmet` respectively. Every adopter was running each check twice
  and getting two findings on one line, where silencing either leaves the other.

  Measured on the 13-repo wild corpus (~1,900 files of real Express and NestJS
  code): 43 findings removed, 355 → 312, and 21 CSRF locations were being
  reported by both rules at once.

  The rules remain exported, so anyone enabling them explicitly is unaffected.
  They are simply no longer on by default.

### Patch Changes

- [#475](https://github.com/ofri-peretz/eslint/pull/475) [`db73308`](https://github.com/ofri-peretz/eslint/commit/db7330857b4669b4ed325dc561f46f82905c56ba) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Stop reporting on evidence that lives in another file, or on no LDAP evidence at all

  **express-security — `require-helmet`, `require-rate-limiting`.** Both required
  `express()` and the middleware registration to be in the _same file_. Splitting
  setup into `setAppConfigurations(app)` is the normal shape for any non-toy
  Express app, so both reported ToniR7/express-typescript-starter, which registers
  `helmet()` and its rate limiter in `utils/appInitialization.ts` and has both
  packages in `dependencies`.

  They now abstain once the app binding is passed to another function: the
  middleware stack is assembled somewhere the rule cannot see, and "no helmet
  here" says nothing about the application.

  **secure-coding — `no-ldap-injection`.** One branch reported any variable whose
  initializer _printed_ containing `req.`, with no LDAP evidence required. It
  flagged `var header = req.headers[field.toLowerCase()]` in **expressjs/morgan**
  — an HTTP logger with no LDAP anywhere — as CWE-90 at CVSS 9.8. The "looks like
  a filter" guard was satisfied by the parentheses of `toLowerCase()`.

  That branch now requires the file to touch LDAP: an `ldapjs`/`ldapts`/
  `activedirectory`/`passport-ldapauth` import (ESM _or_ `require()`, since LDAP
  code in the wild is largely CommonJS), or a call to one of the LDAP sink methods
  the rule already recognises. The rule's other branches each carry their own
  evidence — an LDAP method call, or a literal that parses as a dangerous filter —
  and are unchanged.

- [#494](https://github.com/ofri-peretz/eslint/pull/494) [`4c4af8d`](https://github.com/ofri-peretz/eslint/commit/4c4af8d62b64eabe5be1636345f7a56f63372b43) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Close two false-negative classes across every SDK-evidence gate

  A full false-negative audit ran every gated plugin twice over the 107-repository
  corpus — once with the gates forced open, once as shipped — and compared the
  **6,686 findings the gates silence across 5,235 files**. Of those files, 134 were
  flagged as suspect (the SDK _is_ imported but the gate closed anyway), and two
  real defect classes came out of verifying them one by one.

  **1. TypeScript's import-equals form was invisible to four of the five gates.**
  `import express = require('express')` is a `TSImportEqualsDeclaration` whose
  module reference is a `TSExternalModuleReference` — not a `require`
  `CallExpression` — so the dynamic-load arm never saw it. **82 corpus files
  written this way for Express alone had every rule in the plugin silenced.** Only
  `mongodb-security` handled it, and only because an earlier audit forced the
  issue. Now handled by express, lambda, postgresql and vercel-ai too.

  **2. Deno's module specifiers were unrecognisable to all five.**
  `npm:@aws-sdk/client-bedrock-runtime` and
  `https://deno.land/x/postgres@v0.17.0/mod.ts` are ordinary SDK imports in Deno
  and Supabase Edge Functions; the prefix made the specifier unmatchable and the
  whole plugin abstained on real SDK code. Both forms are now normalised before
  the package test.

  **`postgresql-security` also had no dynamic `import()` arm at all** — alone
  among the five — so a file that lazily loads its driver was silenced entirely.
  Every other gate has carried that arm since [#481](https://github.com/ofri-peretz/eslint/issues/481).

  **Measured, not assumed.** Re-sweeping the same 119,271 files with the fixes:
  **198 findings recovered across 88 files** (196 express, 1 postgres, 1 lambda)
  and **zero regressions** — nothing that reported before is silenced now.

  The two non-Express recoveries are the clearest illustration of what was broken:
  `no-missing-authorization-check` on a Supabase Edge Function calling Bedrock, and
  `no-missing-client-release` on a Deno postgres pool driver. Both are real
  serverless code that the ecosystem was blind to.

  Verification also **ruled out** four groups the generous probe flagged, rather
  than widening the gates to swallow them: `@serverless/*` and
  `@aws-lambda-powertools/*` hits were the frameworks' own source (one specifier
  was inside a JSDoc `@example` block), and `@payloadcms/db-mongodb` /
  `@medusajs/deps/pg` were type-only imports of adapter packages in files that
  never touch the driver.

  Each new arm ships a positive control in the plugin's `module-gate.lock.test.ts`
  — import-equals, `npm:`, and `deno.land/x` for every gate, plus the dynamic
  `import()` case for postgres — so none of them can regress silently. All four
  packages remain at 100% statements / branches / functions / lines.

- Updated dependencies [[`574b1ae`](https://github.com/ofri-peretz/eslint/commit/574b1aef52bdf06f0e48b3d86e9c67206a5a6617)]:
  - @interlace/eslint-devkit@1.12.0

## 1.5.6

### Patch Changes

- [#407](https://github.com/ofri-peretz/eslint/pull/407) [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Correct the declared ESLint floor: `^8.0.0` → `^8.40.0`.

  `context.sourceCode` landed in ESLint 8.40. The shared devkit reads it without a
  fallback and 20 plugins read it directly, so on ESLint 8.0–8.39 the install
  resolved cleanly and then every rule threw
  `Cannot read properties of undefined (reading 'ast')` at lint time — npm reported
  nothing, because the manifest claimed the version was supported.

  Measured on 8.0.0 / 8.39.0 (throw on load) versus 8.40.0 / 8.57.1 / 9.0.0 /
  9.39.2 / 10.8.0 (all produce the expected finding). No runtime behaviour
  changes; this only makes the manifest match what the code can actually run.

- [#329](https://github.com/ofri-peretz/eslint/pull/329) [`75d3497`](https://github.com/ofri-peretz/eslint/commit/75d349787f8ec081ae961cc4984ea4973c8be730) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Test infrastructure only — no rule, config, or API behavior changes. These
  packages ship `src/` in their npm tarball, so the moved SDK compatibility specs
  technically alter the published files, hence the patch bump.

  The `src/__compatibility__/` suites no longer run as part of each package's
  default `vitest` run. They assert the export surface of the third-party SDK
  (express, jose, @middy/core, mongodb, @nestjs/common, pg, ai), not our rules, and
  `sdk-compatibility.yml` already exercises them against each SDK's `@latest` —
  the only run that produces new signal. Loading those SDK graphs on a cold module
  cache was measured at 82s (express) and 209s (`@nestjs/common`), which blew every
  per-file hook timeout and blocked unrelated local commits via the lefthook
  `tests-affected` pre-commit hook. The ceiling now lives once in
  `vitest.compat.config.mts`, sized off those cold numbers.

- [#423](https://github.com/ofri-peretz/eslint/pull/423) [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Correct the ESLint peer range shown in the README Compatibility table.

  The manifest floor moved to 8.40.0, but every package README still advertised
  `^8.0.0 || ^9.0.0 || ^10.0.0`. The README is what npm renders on the package
  page, so the requirement consumers actually read disagreed with the one npm
  enforced: an install on 8.39.x warns about a peer conflict while the README
  says that version is supported.

  The range was missed by the original sweep because a markdown table escapes
  the union as `\|\|`, so a grep for the plain shape matched none of the 29
  files.

  Also updates `.agent/rules/readme-structure.md` and
  `.agent/compatibility-matrix.md`, which template this table for new packages,
  and adds a README-vs-manifest assertion to
  `scripts/__tests__/eslint-peer-floor.test.ts` so the two cannot drift again.

- Updated dependencies [[`b59e984`](https://github.com/ofri-peretz/eslint/commit/b59e984f8f98dcb59e6bd5d4ef23a75376821d17), [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25), [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211)]:
  - @interlace/eslint-devkit@1.11.0

## 1.5.5

### Patch Changes

- [#411](https://github.com/ofri-peretz/eslint/pull/411) [`d0cc8b6`](https://github.com/ofri-peretz/eslint/commit/d0cc8b647a41c1a85950c87a60296ece0f3abc31) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Ship the JavaScript without tsc's layout.

  Every emitted `.js` is re-written through esbuild's `minifyWhitespace`, which
  removes indentation and line breaks. Across the ecosystem that is 3233 kB ->
  2023 kB of shipped JavaScript, a 37% cut; on disk a package install drops about
  28%. Indentation alone was ~32% of a compiled rule file.

  This is deliberately NOT minification. Identifiers keep their names, string
  contents are untouched, and the syntax tree is not rewritten — rule `meta`
  (messages, schema, docs URLs) stays byte-identical, which is what the docs site
  and `--print-config` read, and a stack trace from inside a rule still names
  the function it came from. Full mangling would have bought another 4 kB gzipped
  and cost both.

  Verified against the published artifact: identical lint findings including
  message IDs, identical rule names, and zero differences across every rule's
  meta, messages, schema and presets.

- Updated dependencies [[`7663cfd`](https://github.com/ofri-peretz/eslint/commit/7663cfda0d2c41b4c7dc0b4c680550cb74a27faa), [`d0cc8b6`](https://github.com/ofri-peretz/eslint/commit/d0cc8b647a41c1a85950c87a60296ece0f3abc31)]:
  - @interlace/eslint-devkit@1.10.0

## 1.5.4

### Patch Changes

- [#383](https://github.com/ofri-peretz/eslint/pull/383) [`868c4a8`](https://github.com/ofri-peretz/eslint/commit/868c4a857e26b632741374e34401e55246daf01e) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Document every rule option, and add `description` to the schemas that had none

  282 working options across 123 rules had no row in their rule's Options table,
  and 62 rule docs had no Options section at all. An option nobody can find is,
  in practice, an option that does not exist — the only difference from a dead
  one is that the code is there.

  Schema descriptions are now the source of truth, so editors and any tooling
  that reads `meta.schema` get them too, not just the docs site. 75 options that
  had no description anywhere got one written from their own default value and
  the rule's stated purpose.

  Rule behaviour is unchanged. This is documentation plus schema `description`
  metadata; no detection, option name, or default was touched.

- [#381](https://github.com/ofri-peretz/eslint/pull/381) [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Load rule modules on demand instead of at plugin load.

  Every plugin barrel used to `require` all of its rules the moment ESLint loaded
  the plugin, whether or not your config enabled them. `plugin.rules[id]` is only
  ever read for rules a config turns on, so the rest was parse-and-compile cost
  for code that never ran.

  The published entry now exposes each rule behind a getter, so a rule module is
  read the first time something asks for it. Measured on a 7-plugin config with 34
  rules enabled: 163 rule modules loaded and 251 ms of plugin load, against 34
  modules and 8.5 ms — total ESLint wall time 251 ms → 109 ms. On a preset that
  enables most of a plugin (`node-security/recommended`, 25 of 37) it is a wash,
  72 ms → 65 ms. It is never slower; the win scales with how many plugins you
  stack and how few of their rules you use.

  Nothing about the plugin API changes. `Object.keys(plugin.rules)` still lists
  every rule without loading any of them, repeated reads return the same object,
  and the `./oxlint` sub-export is the same plugin object it always was.

  `eslint-plugin-jwt` and `eslint-plugin-vercel-ai-security` also re-export their
  rule objects as named top-level exports, which cannot be deferred — those two
  keep loading eagerly.

- [#381](https://github.com/ofri-peretz/eslint/pull/381) [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Declare what we support, load only what we use

  **`tslib` is gone from every package.** It was a NON-optional peer of
  `@interlace/eslint-devkit`, so all 26 plugins declared it as a dependency to
  satisfy that peer — 124 kB every consumer installed so twelve
  `require("tslib")` calls could resolve. The shipped JavaScript now inlines
  the TypeScript helpers instead (`--importHelpers false` on the emit pass that
  already re-writes it), costing ~9.5 kB in devkit. Zero `tslib` requires remain
  anywhere; verified by installing every plugin with no `tslib` in the tree and
  loading all 26 with every rule intact.

  **`eslint-plugin-import-next` had a phantom dependency.** Its rules
  `require("typescript")` at module load, but it was declared in neither
  `dependencies` nor `peerDependencies` — it worked only because something else
  in the tree happened to install it. A clean install crashed the whole plugin,
  not just the type-aware rules. `typescript` is now a required peer, which is
  what the code actually needs.

  **23 "technologies we support" declarations did nothing.** Seven plugins
  listed their target libraries in `peerDependenciesMeta` with no matching
  `peerDependencies` entry, and npm ignores meta for a package that is not
  declared a peer — verified by installing `eslint-plugin-express-security` and
  watching nothing install and nothing warn. `eslint-plugin-jwt` appeared to
  support six JWT libraries and formally supported none. All 23 are now real
  optional peers, matching the convention `pg`, `mongodb`, `prisma` and the
  other nine already followed:

  | plugin                                                          | technologies now actually declared                                                                    |
  | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
  | `eslint-plugin-jwt`                                             | jsonwebtoken, @nestjs/jwt, express-jwt, jose, jwks-rsa, jwt-decode                                    |
  | `eslint-plugin-lambda-security`                                 | @aws-sdk/client-lambda, @middy/core, @middy/http-cors, @middy/http-security-headers, @middy/validator |
  | `eslint-plugin-express-security`                                | express, helmet, cors, csurf, express-rate-limit                                                      |
  | `eslint-plugin-nestjs-security`                                 | @nestjs/common, @nestjs/throttler, class-validator, class-transformer                                 |
  | `eslint-plugin-vercel-ai-security`                              | ai                                                                                                    |
  | `eslint-plugin-maintainability`, `eslint-plugin-react-features` | typescript                                                                                            |

  All optional, so nothing is installed on the consumer’s behalf — the
  declaration is the supported-technology signal, which is exactly what it was
  meant to be.

  **A new gate compares declared dependencies against what the emitted
  JavaScript actually loads**, in both directions: a `require` with no
  declaration (works until someone installs cleanly) and a declaration nothing
  requires (weight every consumer pays). It understands that a dependency may
  exist to satisfy an optional peer of another dependency, which is why
  `eslint-plugin-import-next` legitimately declares `oxc-resolver` that devkit
  lazily loads.

- [#335](https://github.com/ofri-peretz/eslint/pull/335) [`47cde07`](https://github.com/ofri-peretz/eslint/commit/47cde07f13fb128e973a46f2a66a68c3419cdef3) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix the `./oxlint` subpath export, which pointed at `src/oxlint.js` — a file no build produces. `require('<package>/oxlint')` threw MODULE_NOT_FOUND on every published package, while every README documented that exact wiring for oxlint's `jsPlugins`. The export now points at the build output, `dist/src/oxlint.js`.

  The path was hardcoded in `scripts/generate-oxlint-shims.ts`, so the generator rewrote any manual correction back to the broken value on the next drift check — fixed there rather than per package.

  This release also carries npm provenance: the affected packages were last published from a workstation, which has no OIDC token to attest with, so the published tarballs had no attestation. Publishing through the release workflow signs them.

- [#335](https://github.com/ofri-peretz/eslint/pull/335) [`47cde07`](https://github.com/ofri-peretz/eslint/commit/47cde07f13fb128e973a46f2a66a68c3419cdef3) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix SDK peer declarations that npm silently ignored

  Twelve plugins listed their target SDKs under `peerDependenciesMeta` with
  `{"optional": true}` but never declared them in `peerDependencies`. npm drops
  any `peerDependenciesMeta` entry that has no matching `peerDependencies` key,
  so the metadata was inert — these packages effectively declared **no SDK peer
  at all**. Nothing warned: the failure mode of a dependency you never declared
  is silence.

  Each SDK now appears in both maps, matching the shape `eslint-plugin-pg` and
  `eslint-plugin-mongodb-security` already use — a supported major range in
  `peerDependencies`, `optional: true` in `peerDependenciesMeta`:

  | Plugin               | SDK                              | Range                                        |
  | :------------------- | :------------------------------- | :------------------------------------------- |
  | `express-security`   | `express`                        | `^4.0.0 \|\| ^5.0.0`                         |
  |                      | `helmet`                         | `^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0`             |
  |                      | `cors`                           | `^2.0.0`                                     |
  |                      | `csurf`                          | `^1.0.0`                                     |
  |                      | `express-rate-limit`             | `^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0` |
  | `jwt`                | `jsonwebtoken`                   | `^8.0.0 \|\| ^9.0.0`                         |
  |                      | `@nestjs/jwt`                    | `^9.0.0 \|\| ^10.0.0 \|\| ^11.0.0`           |
  |                      | `express-jwt`                    | `^7.0.0 \|\| ^8.0.0`                         |
  |                      | `jose`                           | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0`             |
  |                      | `jwks-rsa`                       | `^3.0.0 \|\| ^4.0.0`                         |
  |                      | `jwt-decode`                     | `^3.0.0 \|\| ^4.0.0`                         |
  | `lambda-security`    | `@aws-sdk/client-lambda`         | `^3.0.0`                                     |
  |                      | `@middy/core`                    | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/http-cors`               | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/http-security-headers`   | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/validator`               | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  | `maintainability`    | `typescript`                     | `>=4.8.4`                                    |
  | `nestjs-security`    | `@nestjs/common`                 | `^9.0.0 \|\| ^10.0.0 \|\| ^11.0.0`           |
  |                      | `@nestjs/throttler`              | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0`             |
  |                      | `class-validator`                | `^0.14.0 \|\| ^0.15.0`                       |
  |                      | `class-transformer`              | `^0.5.0`                                     |
  | `react-features`     | `typescript`                     | `>=4.8.4`                                    |
  | `vercel-ai-security` | `ai`                             | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  | `jwt-security`       | same six as `jwt`                | (identical ranges)                           |
  | `openai-security`    | `openai`                         | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@openai/agents`                 | `>=0.1.0 <1.0.0`                             |
  | `anthropic-security` | `@anthropic-ai/sdk`              | `>=0.1.0 <1.0.0`                             |
  |                      | `@anthropic-ai/claude-agent-sdk` | `>=0.1.0 <1.0.0`                             |
  | `gemini-security`    | `@google/genai`                  | `^1.0.0 \|\| ^2.0.0`                         |
  | `mcp-sdk-security`   | `@modelcontextprotocol/sdk`      | `^1.0.0`                                     |

  Ranges were taken from each SDK's real release history, bounded below by the
  oldest major whose call shape the rules still match and above by the current
  major. `cors`, `csurf`, `class-transformer` and `@aws-sdk/client-lambda` have
  only ever shipped one usable major. The `ai` range spans v4 because
  `require-max-steps` deliberately accepts both the v4 `maxSteps` option and the
  v5+ `stopWhen` form. The two `typescript` entries reuse the `>=4.8.4` bound
  `@interlace/eslint-devkit` already declares, since these are the same
  type-aware-graceful rules behind the same optional TS program.

  Every range admits the version this repo's `__compatibility__` specs are
  actually tested against, so the declaration cannot drift from what CI proves.

  The four SDKs still on `0.x` (`@openai/agents`, both Anthropic packages) use an
  explicit `>=0.1.0 <1.0.0` rather than a caret, because `^0.115.0` resolves to
  `>=0.115.0 <0.116.0` — a range narrow enough to warn on almost every real
  install. These rules match on call shape and never import the SDK, so the
  honest constraint is the pre-1.0 line, not a single minor.

  `peer-declaration-integrity.test.ts` now locks the invariant across every
  workspace package: a `peerDependenciesMeta` key with no `peerDependencies` twin
  fails the suite and is named in the diff. This class had already been fixed
  once, in a commit that never merged — nothing went red in its absence, so the
  bug came back on four newly published packages. A silent failure needs a lock,
  not review attention.

  **Nothing to migrate.** Every entry stays optional, so no install adds a
  package or emits a warning when the SDK is absent. What changes is that a
  consumer on an unsupported major now gets a peer warning instead of nothing —
  which was the point of the metadata in the first place.

- Updated dependencies [[`85e57a7`](https://github.com/ofri-peretz/eslint/commit/85e57a7c2facace33cae73749f6385fb8c7da41b), [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98), [`e5d31ab`](https://github.com/ofri-peretz/eslint/commit/e5d31abb924de8473ba64093d6d514f3c44049ae), [`1fb1cad`](https://github.com/ofri-peretz/eslint/commit/1fb1caddf8e5c20d43de9cede5d66565b297bee6), [`d1a3d8c`](https://github.com/ofri-peretz/eslint/commit/d1a3d8c62778ed027a8c522a3cf9b12a3b1c90b9)]:
  - @interlace/eslint-devkit@1.8.0

## 1.5.3

### Patch Changes

- [#364](https://github.com/ofri-peretz/eslint/pull/364) [`86baa02`](https://github.com/ofri-peretz/eslint/commit/86baa026485bf93d63f1523d6eb382e0a40cbb3f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add the ecosystem and oxlint marks to the README logo row. Each plugin now
  leads with Interlace -> its ecosystem (node, nestjs, express, react, mongodb,
  postgresql, mysql, sqlite, prisma, drizzle, knex, typeorm, sequelize, lambda,
  vercel, jwt) -> oxlint -> ESLint; the generic quality plugins carry the row
  without an ecosystem mark. README-only change - no rule behaviour is affected.
  The patch bump is what carries the new README onto npm, which only refreshes a
  package README on publish.

## 1.5.2

### Patch Changes

- [#358](https://github.com/ofri-peretz/eslint/pull/358) [`1b8c0df`](https://github.com/ofri-peretz/eslint/commit/1b8c0df38d460dda7d18e886c891984208e62259) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix SDK peer declarations that npm silently ignored

  Seven plugins listed their target SDKs under `peerDependenciesMeta` with
  `{"optional": true}` but never declared them in `peerDependencies`. npm drops
  any `peerDependenciesMeta` entry that has no matching `peerDependencies` key,
  so the metadata was inert — these packages effectively declared **no SDK peer
  at all**. Nothing warned: the failure mode of a dependency you never declared
  is silence.

  Each SDK now appears in both maps, matching the shape `eslint-plugin-pg` and
  `eslint-plugin-mongodb-security` already use — a supported major range in
  `peerDependencies`, `optional: true` in `peerDependenciesMeta`:

  | Plugin               | SDK                            | Range                                        |
  | :------------------- | :----------------------------- | :------------------------------------------- |
  | `express-security`   | `express`                      | `^4.0.0 \|\| ^5.0.0`                         |
  |                      | `helmet`                       | `^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0`             |
  |                      | `cors`                         | `^2.0.0`                                     |
  |                      | `csurf`                        | `^1.0.0`                                     |
  |                      | `express-rate-limit`           | `^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0` |
  | `jwt`                | `jsonwebtoken`                 | `^8.0.0 \|\| ^9.0.0`                         |
  |                      | `@nestjs/jwt`                  | `^9.0.0 \|\| ^10.0.0 \|\| ^11.0.0`           |
  |                      | `express-jwt`                  | `^7.0.0 \|\| ^8.0.0`                         |
  |                      | `jose`                         | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0`             |
  |                      | `jwks-rsa`                     | `^3.0.0 \|\| ^4.0.0`                         |
  |                      | `jwt-decode`                   | `^3.0.0 \|\| ^4.0.0`                         |
  | `lambda-security`    | `@aws-sdk/client-lambda`       | `^3.0.0`                                     |
  |                      | `@middy/core`                  | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/http-cors`             | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/http-security-headers` | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/validator`             | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  | `maintainability`    | `typescript`                   | `>=4.8.4`                                    |
  | `nestjs-security`    | `@nestjs/common`               | `^9.0.0 \|\| ^10.0.0 \|\| ^11.0.0`           |
  |                      | `@nestjs/throttler`            | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0`             |
  |                      | `class-validator`              | `^0.14.0 \|\| ^0.15.0`                       |
  |                      | `class-transformer`            | `^0.5.0`                                     |
  | `react-features`     | `typescript`                   | `>=4.8.4`                                    |
  | `vercel-ai-security` | `ai`                           | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |

  Ranges were taken from each SDK's real release history, bounded below by the
  oldest major whose call shape the rules still match and above by the current
  major. `cors`, `csurf`, `class-transformer` and `@aws-sdk/client-lambda` have
  only ever shipped one usable major. The `ai` range spans v4 because
  `require-max-steps` deliberately accepts both the v4 `maxSteps` option and the
  v5+ `stopWhen` form. The two `typescript` entries reuse the `>=4.8.4` bound
  `@interlace/eslint-devkit` already declares, since these are the same
  type-aware-graceful rules behind the same optional TS program.

  Every range admits the version this repo's `__compatibility__` specs are
  actually tested against, so the declaration cannot drift from what CI proves.

  **Nothing to migrate.** Every entry stays optional, so no install adds a
  package or emits a warning when the SDK is absent. What changes is that a
  consumer on an unsupported major now gets a peer warning instead of nothing —
  which was the point of the metadata in the first place.

- Updated dependencies [[`e8e9ee6`](https://github.com/ofri-peretz/eslint/commit/e8e9ee6d521bac301d0554e54ec22afbe8f49e98)]:
  - @interlace/eslint-devkit@1.7.0

## 1.5.1

### Patch Changes

- [#338](https://github.com/ofri-peretz/eslint/pull/338) [`dc25c81`](https://github.com/ofri-peretz/eslint/commit/dc25c81ffda3c261c9f3d80a87931679cf8c059f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Re-publish every package so npm carries the optimised artifact

  No source changed. This is a no-op patch whose entire purpose is to ship the
  artifact the current build already produces.

  **Manifests.** `scripts` and `devDependencies` are now stripped from every
  published `package.json`. Neither can do anything in a consumer’s
  node_modules — npm never runs one and never installs the other — but they
  shipped in all 27 manifests, cluttered the npm page, and were read by SCA
  tools scanning installed manifests. No package declares a lifecycle hook, so
  nothing observable changes. Every published package is bumped so this applies
  uniformly rather than to a subset.

  **Tarballs.** 20 packages were last published before the build pipeline
  changed and still ship `AGENTS.md`, `CHANGELOG.md`, JSDoc in the emitted
  `.js`, and the full generated `.d.ts` tree:

  | package                            | published | rebuilt | saving  |
  | ---------------------------------- | --------- | ------- | ------- |
  | `eslint-plugin-react-features`     | 547 kB    | 320 kB  | −227 kB |
  | `eslint-plugin-secure-coding`      | 653 kB    | 477 kB  | −176 kB |
  | `eslint-plugin-conventions`        | 241 kB    | 116 kB  | −125 kB |
  | `eslint-plugin-browser-security`   | 380 kB    | 291 kB  | −89 kB  |
  | `eslint-plugin-maintainability`    | 178 kB    | 116 kB  | −62 kB  |
  | `eslint-plugin-react-a11y`         | 232 kB    | 173 kB  | −59 kB  |
  | `eslint-plugin-reliability`        | 148 kB    | 90 kB   | −58 kB  |
  | `eslint-plugin-vercel-ai-security` | 187 kB    | 130 kB  | −57 kB  |
  | `eslint-plugin-operability`        | 90 kB     | 43 kB   | −47 kB  |
  | `eslint-plugin-jwt`                | 140 kB    | 95 kB   | −45 kB  |
  | `eslint-plugin-modularity`         | 98 kB     | 58 kB   | −40 kB  |
  | `eslint-plugin-nestjs-security`    | 122 kB    | 86 kB   | −36 kB  |
  | `eslint-plugin-sqlite-security`    | 54 kB     | 20 kB   | −34 kB  |
  | `eslint-plugin-sequelize-security` | 54 kB     | 21 kB   | −34 kB  |
  | `eslint-plugin-prisma-security`    | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-mysql-security`     | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-typeorm-security`   | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-drizzle-security`   | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-knex-security`      | 51 kB     | 19 kB   | −32 kB  |
  | `eslint-plugin-modernization`      | 45 kB     | 38 kB   | −7 kB   |

  Those 20 go from 3428 kB to 2169 kB — **−36.7%**. The remaining
  7 were released after the pipeline change and only gain the manifest strip.

  A new check in `scripts/check-published-artifacts.ts` fails the build if
  `scripts` or `devDependencies` ever reappear in a published manifest, so the
  strip cannot silently regress.

  The dependency ranges did **not** need updating: every plugin pins
  `@interlace/eslint-devkit` with a caret that 1.6.0 satisfies, verified by a
  clean install of an unchanged plugin resolving devkit 1.6.0 with zero
  dependencies and no `typescript` in the tree.

- Updated dependencies [[`dc25c81`](https://github.com/ofri-peretz/eslint/commit/dc25c81ffda3c261c9f3d80a87931679cf8c059f)]:
  - @interlace/eslint-devkit@1.6.1

## 1.5.0

### Minor Changes

- [#313](https://github.com/ofri-peretz/eslint/pull/313) [`1f4fc05`](https://github.com/ofri-peretz/eslint/commit/1f4fc05b4798020d7ad9f2524256ba4f2bcbb2a9) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Eight new rules closing the two fixable gaps found by the F#24/F#26 coverage
  benchmark (CWE Top 25 map + framework-depth matrix).

  **Express — the helmet header family** (the depth gap where SonarJS led 17 rules
  to our 14; `require-helmet` only proved the middleware was mounted, never that
  its protections were still on):

  - `no-disabled-helmet-protections` (CWE-693) — `helmet({ contentSecurityPolicy: false })` and the rest of the disabled-default family, helmet 6 and 7 spellings
  - `require-strict-transport-security` (CWE-319) — HSTS disabled, `max-age` below the 180-day preload floor, or `includeSubDomains: false`
  - `no-unsafe-csp-directives` (CWE-79 / 1021 / 311) — `'unsafe-inline'`, `'unsafe-eval'`, wildcard sources, `frame-ancestors '*'`, missing `frame-ancestors` under `useDefaults: false`, and `upgradeInsecureRequests: null`
  - `no-permissive-trust-proxy` (CWE-348) — `app.set('trust proxy', true)`, which makes `req.ip` client-controlled and every rate-limit bucket forgeable

  **Express — CWE Top 25 (2025) access-control adjacency** (three of the four
  JS-applicable entries we did not cover):

  - `require-route-authentication` (CWE-306) — critical-function routes with no auth middleware and no principal read in the handler
  - `no-client-controlled-authorization` (CWE-863) — `if (req.body.role === 'admin')`: the check runs, and passes for anyone who sets the field
  - `no-idor-resource-access` (CWE-639) — `Invoice.findById(req.params.id)` in a handler that never mentions the caller

  **Node — the fourth adjacency** (CWE-77, generic command injection, previously
  covered only as CWE-78):

  - `no-dynamic-command-string` (CWE-77) — an assembled command string handed to a shell flag (`spawn('bash', ['-c', …])`) or to a command-runner that does not escape (`execaCommand`, `$.raw`)

  In `recommended`, the five structural rules ship as `error`; the three
  access-control rules ship as `warn` — their critical-path / authorization-attribute
  / lookup-method vocabularies are name-based, and naming heuristics never carry
  enforcement severity (plugin scope-audit invariant I3).

### Patch Changes

- Updated dependencies [[`a5fad9f`](https://github.com/ofri-peretz/eslint/commit/a5fad9f97a5ef5a64c091d5174fec74fbe1e96c3), [`0231140`](https://github.com/ofri-peretz/eslint/commit/023114046b2844d3daab88f40293bddd75519fe3), [`4cc62d6`](https://github.com/ofri-peretz/eslint/commit/4cc62d63908f91a7c54addadf21678c46c2bcc19)]:
  - @interlace/eslint-devkit@1.6.0

## 1.4.0

### Minor Changes

- [#292](https://github.com/ofri-peretz/eslint/pull/292) [`5664efd`](https://github.com/ofri-peretz/eslint/commit/5664efdc4df72a8621253b2d500c82b09944fd49) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - **`express-security/no-exposed-debug-endpoints` — only route registrations count.** The rule had a second listener that reported _any_ bare string literal equal to a debug path (`/admin`, `/health`, `/debug`, …) anywhere in a file. A redirect-URL constant tripped it while authoring benchmark corpus fixtures — `const ADMIN_PATH = '/admin'`, `res.redirect('/admin')` and `if (req.path === '/health')` were all CWE-489 "Exposed Debug Endpoint" findings, none of which registers an endpoint. That listener is gone: a literal is reported only as the path argument of an express route registration.

  The registration check also now covers every express routing method (`put`, `patch`, `delete`, `head`, `options`, `all`) rather than just `get` / `post` / `use`, plus the chained route builder (`app.route('/admin').delete(handler)`), so `app.delete('/admin/users/:id', handler)` is caught where it previously was not. Conversely, `app.get(name)` with a single argument is an application-setting lookup rather than a route registration and is no longer reported.

- [#293](https://github.com/ofri-peretz/eslint/pull/293) [`d6e2b3c`](https://github.com/ofri-peretz/eslint/commit/d6e2b3ccdcaed3797cffc49772c1b7fa56e78a82) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Seven new rules closing benchmark-corpus coverage gaps (A-lite research wave):

  - `no-host-header-in-links` (CWE-640) — Host-header poisoning in password-reset/email link construction
  - `no-error-details-in-response` (CWE-209) — stack traces / raw error objects sent to clients
  - `no-sensitive-data-in-query` (CWE-598) — passwords/tokens read from GET query strings
  - `no-user-controlled-render-locals` (CWE-73) — `res.render(view, req.body)` template object injection
  - `no-static-root-exposure` (CWE-548) — `express.static(__dirname)` / `serve-index` directory exposure
  - `require-case-insensitive-path-guard` (CWE-178) — case-sensitive path guards bypassed by `/ADMIN`
  - `require-query-type-guard` (CWE-843) — string methods on `req.query` members without type guards

  In the recommended preset four ship as `error` (`no-host-header-in-links`,
  `no-error-details-in-response`, `no-user-controlled-render-locals`,
  `no-static-root-exposure`) and three as `warn` — the two `require-*` guard
  heuristics plus `no-sensitive-data-in-query`, which matches on parameter names
  and so never gets enforcement severity.

### Patch Changes

- [#298](https://github.com/ofri-peretz/eslint/pull/298) [`a53887f`](https://github.com/ofri-peretz/eslint/commit/a53887fdcb4ba5fad0d9f06a19a295d125c7e144) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - **`express-security/no-missing-security-headers` — `.set()` on a non-response receiver is not a header call.** The rule matched `setHeader` / `header` / `set` on the method name alone, so `url.searchParams.set('page', '2')` and `app.set('view engine', 'ejs')` were reported as CVSS 7.5 missing-security-header findings — a false positive on two of the most common calls in an Express codebase. The receiver must now be an HTTP response (`res` / `resp` / `response` / `reply`, including `ctx.res.set(…)` and `this.response.header(…)`). The same predicate gates header _collection_, so a `Content-Security-Policy` string passed to an unrelated `.set()` no longer satisfies the requirement for a real response in the same scope.

- [#294](https://github.com/ofri-peretz/eslint/pull/294) [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Rewrite `description` and `keywords` on every published package for npm search discovery. npm ranks on name, description, and keywords, and the registry only picks up these fields at publish — so this is metadata-only and takes effect for each package on its next release.

  **Descriptions now lead with the search phrase.** Every one starts `ESLint plugin for <the thing you'd search>` instead of a brand-first or category-first framing, and names the concrete vulnerabilities the plugin actually detects. Three were corrected while doing so:

  - `eslint-plugin-import-next` claimed "100x faster no-cycle detection". No 100x measurement exists: `CLAIMS.md` records **3.1x end-to-end** (8x in pure rule execution) on a 5,483-file React codebase, and the highest number in any benchmark result is 54.9x on the synthetic corpus. The description now states the real-codebase figure.
  - `eslint-plugin-secure-coding` claimed SQL injection, XSS and CSRF coverage — none of which are its rules. It now names what it does detect: LDAP, XPath, XXE, GraphQL and template injection, unsafe deserialization, ReDoS, missing authentication, and PII in logs.
  - `eslint-plugin-secure-coding` ("89 rules") and `eslint-plugin-react-a11y` ("37 rules") hard-coded rule counts that had drifted from reality. Counts are generated into `interlace-numbers.json`; hand-typed copies are removed rather than corrected.

  **Keywords now match the vocabulary of the plugins that rank.** `eslint-plugin-security`, `eslint-plugin-jsx-a11y`, `eslint-plugin-n` and `eslint-plugin-import` all carry the `eslint` / `eslintplugin` / `eslint-plugin` trio — six of our packages were missing `eslintplugin`, and every one now carries all three plus `static-analysis`, `linting` and `code-quality`. Security plugins add `sast`, `appsec` and `vulnerability`; `node-security` and `secure-coding` also carry `nodesecurity`, the exact keyword `eslint-plugin-security` ranks on. Each plugin gained the CWE identifiers and attack names for what it detects (`cwe-78` command injection, `cwe-22` path traversal, `cwe-89` SQL injection, `cwe-79` XSS, `cwe-347` JWT algorithm confusion, `cwe-352` CSRF, `cwe-943` NoSQL injection), and `node-security` gained the crypto vocabulary it had been missing entirely despite absorbing the crypto rule set (`crypto`, `cryptography`, `weak-hash`, `md5`, `sha1`, `timing-attack`).

  No rule behavior, exports, or configuration changes.

- Updated dependencies [[`e1cdf83`](https://github.com/ofri-peretz/eslint/commit/e1cdf83e3db761907f0ab06f7fc6c1f1da7513a5), [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358)]:
  - @interlace/eslint-devkit@1.4.3

## 1.3.4

### Patch Changes

- [#269](https://github.com/ofri-peretz/eslint/pull/269) [`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - docs: dual-logo README header (Interlace mark + ESLint mark side by side) and closing Interlace footer — refreshes the README rendered on npmjs.com. No runtime changes.

- Updated dependencies [[`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad)]:
  - @interlace/eslint-devkit@1.4.2

## 1.3.3

### Patch Changes

- [#252](https://github.com/ofri-peretz/eslint/pull/252) [`d67e395`](https://github.com/ofri-peretz/eslint/commit/d67e3953c2748ad36e6aebe0f24b1d04e518b4d0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix Codecov badge showing "unknown" — switch from flag to component URL format

## 1.3.2

### Patch Changes

- [#225](https://github.com/ofri-peretz/eslint/pull/225) [`34ff5a8`](https://github.com/ofri-peretz/eslint/commit/34ff5a8e6f5126c5d1c0a524759e0af2b5476b46) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - CI-only: pin all coverage thresholds at 100% (integration target, merges last).

## 1.3.1

### Patch Changes

- [#213](https://github.com/ofri-peretz/eslint/pull/213) [`391dbe6`](https://github.com/ofri-peretz/eslint/commit/391dbe6b39f78d549379218567cb959649f8c614) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Align every security rule's `meta.docs.cvss` to the CVSS its finding actually
  emits. The emitted machine-readable message sources its `CVSS:x` from
  `CWE_MAPPING` via `formatLLMMessage` → `enrichFromCWE`, but the static
  `meta.docs.cvss` documentation field had drifted on 45 rules across these 7
  plugins — e.g. `no-hardcoded-credentials` documented `9.5` while emitting
  `CVSS:9.8` (the value the published article and SARIF/LLM consumers already
  read).

  This corrects the **documentation metadata only** — no emitted finding changes.
  Locked by `security-cvss-docs-consistency.lock.test.ts` (cross-plugin: every
  security rule's `meta.docs.cvss` must equal the CVSS it emits), the
  `no-hardcoded-credentials` rule lock (real ESLint `Linter` emission), and a
  devkit `enrichFromCWE` contract test pinning `CWE-798 → 9.8`.

  Follow-up (not in scope): 50 security rules document a CVSS that never appears
  in any emitted message (their messages carry no CWE), and several rules emit the
  generic CWE score where a rule-specific score may be warranted — both change
  emitted output and are separate decisions.

## 1.3.0

### Minor Changes

- [#169](https://github.com/ofri-peretz/eslint/pull/169) [`ae39ec5`](https://github.com/ofri-peretz/eslint/commit/ae39ec52bf619351e6217a823014fc05bb97d618) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - feat: add `no-user-controlled-redirect` rule — structural CWE-601 open redirect detection

  Fires on `res.redirect(req.query.*)`, `res.redirect(req.body.*)`, and `res.redirect(req.params.*)` — an AST-structural check that passes the naming-heuristic litmus test (rename `res`/`req` to any identifier and the rule still fires, because detection is on the member-access chain, not on variable names). Severity: `error` in flagship config.

### Patch Changes

- [#143](https://github.com/ofri-peretz/eslint/pull/143) [`213cde1`](https://github.com/ofri-peretz/eslint/commit/213cde190ff2aea49ca7c1b533170940f879d9b4) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix(no-missing-null-checks): eliminate 53 false positives via three new narrowing patterns

  Rules that were recognized as null guards are now correctly identified as safe:
  1. **Truthy if guard** — `if (obj) { obj.prop }` — direct truthy check proves non-null. Also covers chains: `if (response)` protects `response.data.items`.
  2. **Short-circuit AND** — `obj && obj.prop` — right side of `&&` only runs when left is truthy.
  3. **Ternary consequent** — `obj ? obj.prop : fallback` — truthy test guards the consequent.

  Also: bumped `beforeAll` timeout to 30 seconds in 7 compatibility test files (`__compatibility__/*.spec.ts`). Native-addon packages routinely exceed the previous 10-second default on a cold ESM load.

- Updated dependencies [[`736a5fe`](https://github.com/ofri-peretz/eslint/commit/736a5fed47e673f6157ea900b29fe2a54e4bc7df)]:
  - @interlace/eslint-devkit@1.4.1

## 1.2.3 — 2026-02-08

### Bug Fixes

- align codecov component IDs with full package names ([2831b968](https://github.com/ofri-peretz/eslint/commit/2831b968))

### Documentation

- fix changelog header format across all packages ([c3a15082](https://github.com/ofri-peretz/eslint/commit/c3a15082))

### ❤️ Thank You

- Ofri Peretz

## 1.2.2 — 2026-02-06

### Bug Fixes

- align codecov component names and update docs components ([0a59a86c](https://github.com/ofri-peretz/eslint/commit/0a59a86c))

### ❤️ Thank You

- Ofri Peretz

## 1.2.1 — 2026-02-02

This was a version bump only for eslint-plugin-express-security to align it with other projects, there were no code changes.

### Documentation

- 📘 Launched new documentation site: [eslint.interlace.tools](https://eslint.interlace.tools/)

## 1.0.0 — 2025-12-29

### Added

#### Headers & CORS Rules (4)

- `require-helmet` - Require helmet middleware for security headers (CWE-693)
- `no-permissive-cors` - Detect wildcard CORS origins (CWE-942)
- `no-cors-credentials-wildcard` - Block credentials: true with wildcard origin (CWE-942)
- `require-express-body-parser-limits` - Require body parser size limits (CWE-770)

#### CSRF & Cookies Rules (2)

- `require-csrf-protection` - Require CSRF middleware for state-changing routes (CWE-352)
- `no-insecure-cookie-options` - Detect missing Secure/HttpOnly cookie attributes (CWE-614)

#### Rate Limiting & DoS Rules (2)

- `require-rate-limiting` - Require rate limiting middleware (CWE-770)
- `no-express-unsafe-regex-route` - Detect ReDoS-vulnerable regex patterns (CWE-1333)

#### GraphQL Rules (1)

- `no-graphql-introspection-production` - Disable GraphQL introspection in production (CWE-200)

#### Presets (4)

- `recommended` - Balanced security defaults
- `strict` - All 9 rules as errors
- `api` - HTTP/API security rules only
- `graphql` - GraphQL-specific rules only

#### Features

- LLM-optimized error messages with CWE references
- OWASP Top 10 2021 alignment (A01, A03, A05, A07)
- Middleware-aware detection (helmet, cors, csurf, express-rate-limit)
- TypeScript support with exported option types
- Comprehensive test coverage (132 tests, 93.15% line coverage)

### Security

- Covers 6 CWEs: 200, 352, 614, 693, 770, 942, 1333
- Maps to OWASP Top 10 2021: A01, A03, A05, A07
