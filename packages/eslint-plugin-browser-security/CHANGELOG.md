# eslint-plugin-browser-security

All notable changes to `eslint-plugin-browser-security` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 3.4.0

### Minor Changes

- **✨ Feature** — `no-unsafe-dompurify-config` now also reports `SAFE_FOR_XML: false`, `<meta>` and `<link>` in `ADD_TAGS`/`ALLOWED_TAGS`, URL attributes in `ADD_URI_SAFE_ATTR` and an `ALLOWED_URI_REGEXP` that is not anchored with `^`, and follows purifiers called as `createDOMPurify(window).sanitize(...)`, assigned after declaration or destructured from an instance. New `strict` option (off by default) also reports form, style, SVG and MathML tags, `WHOLE_DOCUMENT: true` and `RETURN_TRUSTED_TYPE: false`. Expect new findings on upgrade.

### Patch Changes

- **🐛 Fix** — `no-disabled-certificate-validation` now reports a `checkServerIdentity` whose only `return` of a value sits in a nested function: that value never reaches TLS, so every certificate is accepted.

## 3.3.0

### Minor Changes

- **✨ Feature** — Add `require-subresource-integrity`, `no-unsafe-dompurify-config` and `no-angular-bypass-sanitization`. `no-disabled-certificate-validation` now also reports a `checkServerIdentity` override assigned after the connection options are built.

## 3.2.0

### Minor Changes

- **✨ Feature** — Five rules from the unicorn gap: `no-document-cookie` (CWE-1004, strict only), `no-javascript-url` (CWE-79), `no-invalid-sri-integrity` (CWE-353), `require-css-escape` (CWE-74) and `no-ineffective-csp-directive` (CWE-693). The last four are `warn` in `recommended`.

## 3.1.9

### Patch Changes

- **✨ Feature** — five rules for copy-paste slips and accidental thenables, all in `recommended`: `no-all-identical-branches` (every branch of an if/else, switch or ternary runs the same code), `no-duplicate-branch-body` (two branches share one multi-statement body), `no-overwritten-element` (`a[i] = x; a[i] = y;`), `no-label-in-switch` (`case 1: … two: …`, a dropped `case`) and `no-then-property` (an object, class or module defining `then`). They match sonarjs/no-all-duplicated-branches, no-duplicated-branches, no-element-overwrite and no-case-label-in-switch, and unicorn/no-duplicate-if-branches and no-thenable.

  The new rules found three copy-paste branches in our own source, now merged with no behaviour change: the consent check in browser-security `no-tracking-without-consent`, a ternary whose three arms read the same body in react-features `no-unnecessary-rerenders`, and a duplicated push in the secure-coding regex parser.

## 3.1.8

### Patch Changes

- **🐛 Fix** — three adoption-scan false positives, read from the file

  `no-innerhtml` no longer reports a write into an inert holder (a `<template>`, a `<style>`, or a `createHTMLDocument` / `DOMParser` document) whose every use only reads a string back out, a `const` that holds sanitiser output, or a local function that returns it or rewrites all five of `& < > " '`. A template whose content reaches the page, a detached `div`, a branch that skips the sanitiser and an escaper missing the quotes keep reporting (24 of 37 findings on Trilium, plus tldraw, element-web, hedgedoc).

  `require-blob-url-revocation` now sees a revoke that goes through a `useState` setter, a collection that a loop or callback revokes, a function in the file that revokes its argument, an alias of a ref, or a `#private` field. A URL stored where nothing revokes it keeps reporting (tldraw, element-web, Trilium, start-ui-web).

  `no-http-urls` no longer reports a string used only as the namespace argument of `getAttributeNS`, `createElementNS` and their siblings, so an unlisted authority such as `ns.google.com` is covered by position. A constant that is also fetched keeps reporting (element-web).

## 3.1.7

### Patch Changes

- **🐛 Fix** — `no-http-urls` and `no-unencrypted-transmission`: the entries of a URI-scheme prefix table are not reported. An array literal of at least two string elements, every one of which names no host (empty, `tel:`, `https://`, `http://www.`, `ftp://ftp.`, `ftp://anonymous:anonymous@`), is an encoding dictionary such as the NFC URI-record prefix table, never a destination. One element with a host, a non-literal element, a single-element array, and URLs outside an array still report.

## 3.1.6

### Patch Changes

- **🐛 Fix** — stop reporting JSON Schema `$schema` and `$id` identifiers

  `no-http-urls` no longer reports the values of `$schema` and `$id` properties: they identify a schema dialect or document, are compared as strings and never fetched. Only those two keys are exempt; `$ref`, `schemaUrl` and every other key still report.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.2.0`

## 3.1.5

### Patch Changes

- **🐛 Fix** — Found linting open-source Node apps: `require-postmessage-origin-check` skips `navigator.serviceWorker` message listeners, and `no-client-side-auth-logic` skips a confirm-password comparison of two fields of one object.

## 3.1.4

### Patch Changes

- **🐛 Fix** — require-postmessage-origin-check false positive on worker.js

  A worker entry file named exactly `worker.<ext>`, with no
  `<name>.worker.<ext>` prefix, was not recognized as a worker.

## 3.1.3

### Patch Changes

- **🐛 Fix** — allow Google's documented tokeninfo GET in query-credential rule

  `no-credentials-in-query-params` no longer reports `?id_token=` / `?access_token=` on `oauth2.googleapis.com/tokeninfo`, which is a GET with no body form.

## 3.1.2

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

## 3.1.1

### Patch Changes

- **📚 Docs** — ship an AGENTS.md that tells AI assistants how to enable the plugin and what each preset catches

  Generated from the package's own presets and rules, so it cannot drift. `eslint-plugin-secure-coding`: the README no longer shows `...configs.recommended` spread into an array, which threw "not iterable".

## 3.1.0

### Minor Changes

- **🐛 Fix** — worker globals, style-src and a named parameter in three rules

  - `require-postmessage-origin-check`: a worker's global scope has no
    cross-origin sender. `self.onmessage` / `self.addEventListener('message')` is
    not reported in a `*.worker.*` entry file, nor on a receiver that also listens
    for a service-worker lifecycle event (`install`, `activate`, `fetch`, …).
    `window` is never treated as a worker.
  - `no-unsafe-inline-csp`: `'unsafe-inline'` is judged by its directive. It is
    reported under `script-src*`, under `default-src` when no `script-src`
    overrides it, and in a bare source list at a CSP header. `style-src
    'unsafe-inline'` (inline CSS, not script execution) is reported only with the
    new `checkStyleSrc: true` option, under its own MEDIUM message; `img-src` and
    similar are not reported.
  - `no-credentials-in-query-params`: the message names the matched parameter
    (``Credentials detected in URL query parameter `client_secret` ``), so a
    finding on a 1 MB generated literal can be found.

  Docs: four rule docs (`no-postmessage-wildcard-origin`, `no-postmessage-innerhtml`,
  `no-filereader-innerhtml`, `no-unencrypted-transmission`) named a template CWE-693;
  they now name the rule's own CWE.

## 3.0.2

### Patch Changes

- **📚 Docs** — npm descriptions lead with what people search for

  Each description now opens with the search phrase, such as "ESLint NestJS security rules — …" instead of "ESLint plugin for NestJS security — …". npm search ranks that opening phrase above download counts, so the old wording kept these packages out of the results for searches like "eslint security". The oxlint-plugin-* aliases open the same way, with "Oxlint". No rule or code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.4`

## 3.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.1`

## 3.0.0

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

## 2.2.3

### Patch Changes

- **📚 Docs** — README rule counts match the shipped rules (browser-security 46, node-security 43, lambda-security 14). Republishes so the npm page stops showing the old numbers. No rule or config changes.
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.21.2`

## 2.2.2

### Patch Changes

- **🐛 Fix** — `no-clickjacking` recognises a camelCase fetch directive

  A policy is recognised by CSP3's own list of fetch directives rather than by an `-src` suffix, so a camelCase `scriptSrc` policy without `frame-ancestors` is reported like its kebab-case form.

## 2.2.1

### Patch Changes

- **🐛 Fix** — rules match their documented contracts

  Checked against a Quint model of each rule's documented contract (`npm run fidelity`) and by Stryker mutation testing. Among the fixes:

  - `require-postmessage-origin-check` accepts an exact-match allowlist and checks `window.onmessage` handlers.
  - `no-unvalidated-deeplinks` honours validation.
  - `require-csp-headers` requires helmet to be applied with CSP enabled.
  - `no-credentials-in-query-params` matches `access_token` / `client_secret` / `api_key`.
  - `no-insecure-redirects` sees through `!` / `as`.

  Docs that described a wider contract than a deliberately narrowed rule are rewritten. The deprecated rules' docs now name their replacements.

## 2.2.0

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

## 2.1.11

### Patch Changes

- **🐛 Fix** — wrong verdicts surfaced by Stryker mutation testing (batch 2)

  - `no-permissive-cors` now reads a template literal with no substitutions as its text: ``setHeader('Access-Control-Allow-Origin', `*`)``, a template header name, ``{ 'Access-Control-Allow-Origin': `*` }`` and ``cors({ origin: `*` })`` are reported like their quoted spellings. A `cors()` origin bound to a constant (`const ANY = '*'; cors({ origin: ANY })`) is resolved like the header value already was.
  - `no-password-in-url` now reports a password after an empty username, `https://:secret@host`.
  - `require-mime-type-validation` no longer reports multer options that do pass a `fileFilter` when the options object is bound to a name first (`const opts = { fileFilter }; multer(opts)`) or the key is quoted (`{ 'fileFilter': fn }`). It now reports a template-literal prefix test, ``file.type.startsWith(`image/`)``, like `'image/'`, and reads a quoted or computed `fetch` init key (`{ 'body': file }`) as the request body.
  - `no-tracking-without-consent` reads every comparison of a consent flag with a boolean: `hasConsent() !== true`, `!= true` and `false === hasConsent()` mean "no consent". Tracking inside those branches is now reported, and an early `return` on them now guards the code after it.

## 2.1.10

### Patch Changes

- **🐛 Fix** — wrong verdicts surfaced by Stryker mutation testing (batch 1)

  - `require-postmessage-origin-check` no longer reports a `message` listener on a WebSocket, Worker, EventSource or BroadcastChannel held in a class field. This covers a field initialiser (`socket = new WebSocket(url)`), a private field (`#socket = new WebSocket(url)`, `#socket!: WebSocket`, or `this.#socket = new WebSocket(url)` in the constructor), and a quoted computed key (`['connection']: WebSocket`). Those messages have no origin to check. The same receiver was already exempt when assigned in a method or declared as a public field.
  - `no-postmessage-wildcard-origin` now reports a wildcard written as a template literal: ``postMessage(data, `*`)`` and ``{ targetOrigin: `*` }``.
  - `no-disabled-certificate-validation` now reports `process.env.NODE_TLS_REJECT_UNAUTHORIZED = 0` and `` = `0` ``. `process.env` stores every value as a string, so both disable certificate verification exactly like `= '0'`, which was already reported. Only an operator that stores the value counts (`=`, `||=`, `&&=`, `??=`): `+= '0'` appends to the variable and is no longer reported.
  - `no-jwt-in-storage` now treats a template-literal flag like ``setItem('auth_attempted', `1`)`` the same as its quoted spelling `'1'`, which was already exempt.

## 2.1.9

### Patch Changes

- **🐛 Fix** — `no-innerhtml` reported a false positive on an awaited trusted sanitiser

  `isSanitized()` only recognized a trusted sanitiser (from the `trustedSanitizers` allowlist, e.g. `DOMPurify.sanitize` or `sanitize`) when the value being judged was itself a `CallExpression`. `await sanitize(x)` is an `AwaitExpression` wrapping that call, so an async sanitiser wrapper — such as an async DOMPurify wrapper — still reported as unsanitized once a caller `await`ed it, even though the callee was on the default allowlist. `AwaitExpression` is now unwrapped the same way `ChainExpression` already is (for `DOMPurify?.sanitize(x)`), then the call underneath is judged. Reported in #1056.

## 2.1.8

### Patch Changes

- **🧪 Tests** — `no-clickjacking` pins three more shapes where the header NAME is not frame protection

  The fix itself shipped earlier (a declared protection counts only when its VALUE protects). This adds regression cases for a `<meta httpEquiv="X-Frame-Options" content="ALLOWALL">`, the obsolete `ALLOW-FROM`, and prose that merely mentions `x-frame-options`, each of which must still report. No behaviour change.

## 2.1.7

### Patch Changes

- **🐛 Fix** — `no-clickjacking` — a declared frame protection must actually protect.

  fix: `no-clickjacking` — a declared frame protection no longer counts unless it
  actually protects. The predicate matched the `X-Frame-Options` header NAME and
  discarded its value, so the rule's own documented "Incorrect" example —
  `ALLOWALL` — suppressed the report for the entire file; separately, a bare
  `deny` or `sameorigin` string anywhere in the file did the same, with no header
  context. The value now decides, and a bare word counts only where the AST shows
  it is the header's value (header map, Next.js `headers()` pair, or
  `setHeader(name, value)`). All five previously locked `valid` cases are
  unchanged.

## 2.1.6

### Patch Changes

- **🐛 Fix** — `require-websocket-wss` autofix corrupted URLs containing a quote, newline or backslash

  The fixer spliced the string literal's **decoded** `.value` between hardcoded single quotes. That re-encodes the string, and three legal URLs came back wrong:

  ```js
  new WebSocket("ws://h/room's"); // -> 'wss://h/room's'  SyntaxError
  new WebSocket('ws://h/a\nb'); // -> a real newline    SyntaxError, unterminated
  new WebSocket('ws://h/a\\b'); // -> 'wss://h/a\b'     parses, URL SILENTLY changed
  ```

  An apostrophe is an RFC 3986 sub-delim, so the first is an ordinary URL. The third is the one with teeth: it parses, so nothing surfaces — a security rule quietly retargets the connection it claims to have secured.

  This is the only `fixable` rule in the plugin, so `--fix` applies it unreviewed, and the same broken text was offered as an editor suggestion.

  The fix rewrites the scheme inside the literal's **original source text** — the technique this rule's own `TemplateLiteral` branch already used, and the one `QUALITY_STANDARDS.md`'s ✅ example demonstrates. A grep for the naive `` `'${value}'` `` pattern now returns nothing in the monorepo: sibling rules in `conventions` and `express-security` hit this exact class and fixed it already, and their comments name all three failure modes.

  Two consequential details:

  - **Quote style is now preserved.** One pre-existing test asserted that the fix rewrote double quotes to single. That requoting was the _mechanism_ of the corruption, not a feature — quote style belongs to `quotes`/Prettier, not to a CWE-319 transport rule. That assertion is corrected; it was the only test affected.
  - **An escaped scheme (`'\x77s://h'`) reports with no fix.** It decodes to `ws://` but is not spelled that way in source, so a source-text rewrite cannot find it. The URL is still cleartext, so it must still report — but offering a fix that changes nothing is the failure this rule's own header criticises.

  Four fixtures failed before the fix and pass after; two of them failed with RuleTester's own `A fatal parsing error occurred in autofix`.

## 2.1.5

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

## 2.1.4

### Patch Changes

- **🐛 Fix** — three rules read a subscripted member the same as its dotted twin

  - `no-innerhtml` resolved a sink callee on `property.name`, so
    `window['document']['write'](payload)` reached the same sink unreported.
  - `require-blob-url-revocation` keyed paths on the dotted spelling only, so a
    URL created as `preview['src']` was never matched against the revoke written
    as `preview.src` — the two halves of the same lifecycle stopped seeing
    each other.
  - `require-csp-headers` took the last receiver segment only when it was not
    computed, so `ctx['res'].render(v)` read as a template engine returning a
    string rather than a response, and the missing header went unreported.

  Each keeps abstaining on a key chosen at runtime, pinned by its own case.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.2`

## 2.1.3

### Patch Changes

- **🐛 Fix** — no-http-urls still reads a quasi with an uncookable escape

  `@typescript-eslint` 8.68.0 changed `TemplateElement.value.cooked`: 8.54.0
  typed it `string` and emitted the RAW text for an escape it could not cook,
  8.68.0 types it `string | null` and emits `null`. Both directions were verified
  against a real 8.54.0 install, not read off a changelog.

  `no-http-urls` visits `TemplateElement` directly and `no-password-in-url` folds
  its text from a `TemplateLiteral` visitor, so `String.raw` URLs reach both and a
  null `cooked` silently dropped the host or the credential — a real finding lost,
  not a false positive avoided. Both fall back to `raw`, each locked by a test
  that fails without the fallback.

  `detect-mixed-content` guards `!= null` instead: `isSubresourcePosition` reads
  `node.parent`, which for a tagged quasi is the `TaggedTemplateExpression` and
  never the `src=` it sits under, so that shape cannot report whichever text is
  read. The remaining reads are handed argument nodes, where a tagged template
  arrives as `TaggedTemplateExpression` and an untagged one with a bad escape is a
  parse error, so they assert rather than branch on an input that cannot occur.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.1`

## 2.1.2

### Patch Changes

- **🐛 Fix** — header and host-check detection now read a string-subscript method

  `res['setHeader'](…)` sets the same header, `NextResponse['next'](…)` builds
  the same response, and `url['includes']('trusted.com')` is the same incomplete
  host check. `no-missing-security-headers` and `no-incomplete-url-sanitization`
  compared `property.name` first, so 57 of their true positives disappeared
  behind one bracket.

  Three tests had pinned the miss. Two described the guard rather than a
  behaviour ("computed member property", "property is not an Identifier"); the
  third refused `map['url']` as a receiver "not known to hold a URL" while
  accepting `map.url` two lines above. All three now assert the report, and the
  genuinely unknowable runtime-key forms — `res[method](…)`, `url[check](…)`,
  `NextResponse[make](…)` — are pinned as the refusals.

- **🐛 Fix** — the innerHTML sink family and the transport gate read a subscripted member

  `el['innerHTML'] = e.data` and `el['insertAdjacentHTML'](…)` write the same
  markup from the same untrusted payload as the dotted spellings, and
  `axios['get'](…)` / `self['importScripts'](…)` fetch the same resource.
  `no-postmessage-innerhtml`, `no-filereader-innerhtml`,
  `no-websocket-innerhtml`, `no-worker-message-innerhtml` and the shared
  `transport-ownership` gate all compared `property.name` first.

  A sink chosen at runtime — `el[sink] = e.data` — has no statically known name to recognise
  and is now pinned as the refusal in each of the four rules.

- **🐛 Fix** — seven more browser rules read a string-subscript member

  `window['addEventListener']('message', …)`, `URL['createObjectURL'](blob)`,
  `window['open'](location.hash)`, `localStorage['getItem']('isAdmin')`,
  `navigator.serviceWorker['register'](u)`, `res['setHeader'](…)` and
  `req['headers'].origin` all reach exactly what their dotted spellings reach.
  Seven rules compared `property.name` first and went silent on every one.

  One pinned test was a false POSITIVE rather than a miss:
  `require-postmessage-origin-check` reported a message handler that guards on
  `ALLOWED.test(event['origin'])` — a working anchored origin check the rule
  could not see. It is now correctly accepted.

- **🐛 Fix** — cache, IndexedDB and XHR receivers resolve a subscripted member

  `caches['open']('v1')` hands back the same Cache and `tx['objectStore']('vault')`
  the same IDBObjectStore. These are RECEIVER resolvers rather than method-name
  gates: `no-sensitive-data-in-cache` and `no-sensitive-indexeddb` already read
  `c['put'](…)` correctly and lost the finding on the handle instead.

  Also `xhr['open'](m, url)` and the `addEventListener` arm of the
  untrusted-text walk behind `no-unescaped-url-parameter`.

- **🐛 Fix** — `no-insecure-redirects` now reports the string-subscript spelling

  `res['redirect'](req.query.url)` is the same open redirect as
  `res.redirect(req.query.url)`, and `location.hash['slice'](1)` strips the same
  leading `#`. Both went unreported: the sink test and the steerability
  passthrough compared `property.name` before asking what the property was, so a
  single bracket — the notation minifiers and generated clients emit — made the
  finding disappear.

  Four spellings are now pinned in the rule's own tests, so neither half can
  re-open.

- **🐛 Fix** — analytics and Express route detection now read a string-subscript method

  `analytics['track'](…)` reaches the same vendor `analytics.track(…)` does, and
  `app['post']('/x', h)` registers the same unprotected route as `app.post`. Both
  shared utilities compared `property.name` before asking what the property was,
  so four rules — `no-tracking-without-consent`,
  `no-sensitive-data-in-analytics`, `no-missing-csrf-protection` and
  `no-missing-cors-check` — went silent on the notation minifiers emit.

  Two tests had pinned the miss as intended behaviour ("a computed method is not
  a route registration"); neither gave a reason a bracket should change the
  destination. Both now assert the report, with the genuinely unknowable case —
  a method chosen at runtime, `app[verb](…)` — pinned separately as the refusal
  it should be.

- **🐛 Fix** — `app['use'](cors({ origin: '*' }))` installs the same middleware

  `no-missing-cors-check` read the middleware method off `property.name`, so a
  subscripted `use` registered a wildcard CORS config unreported.

- **🐛 Fix** — `r['route']('/x').post(h)` is the same unprotected route chain

  `no-missing-csrf-protection` gated the verb, the `.route(…)` root and the
  `app.use(csrf())` mount on `property.name`, so a fully subscripted router
  chain registered a POST with no CSRF middleware and reported nothing.

- **🐛 Fix** — transmission, CSP and MIME gates resolve a subscripted method

  A member spelled `o['k']` reaches exactly what `o.k` reaches, and these gates
  compared `property.name` before asking what the property was. They now resolve
  through the devkit's `propertyName`, which still abstains on the one shape that
  genuinely cannot be resolved: a key chosen at runtime, whose name is not
  statically known.

- **🐛 Fix** — the CORS checks read subscripted calls and quoted option keys

  `app['use'](cors({…}))` and `{ ['origin']: '*' }` are the same middleware and
  the same option. Three source-text patterns were dotted-only and are now
  named constants accepting either spelling; the `origin` key resolves through
  `objectKeyName` in all three places it is read.

- **🧹 Refactor** — the innerHTML sinks and URL guards no longer cast an unnameable property

  `SET.has(propertyName(node) as string)` reaches the right answer for the wrong
  reason. `propertyName` returns `string | null` because `o[k]` names a property
  the AST cannot read, and that is not the same answer as "named, and not one of
  these" — the cast collapses both, and `Set.prototype.has(null)` being false is
  what made it look correct.

  36 sites across 16 files now ask the two questions separately, via
  `namesOneOf` / `memberPropertyName` from the devkit or an explicit `!== null`.

  No rule behaviour changes: this package's test count and coverage are unchanged.

- **🧹 Refactor** — `no-incomplete-url-sanitization` checks the resolved name explicitly

  `PASSTHROUGH_METHODS.has(propertyName(callee) as string)` leaned on
  `Set.has(null)` being false, which spells "the name could not be resolved" and
  "the name is not in the set" identically. The check is now explicit, and the
  node-type comparisons beside it use `AST_NODE_TYPES` rather than raw strings.
  No behaviour change.

- **🐛 Fix** — sanitiser, logger, postMessage and query gates read a subscripted member

  `DOMPurify['sanitize'](html)`, `container['logger'].warn(…)`,
  `w['postMessage'](data, '*')` and `User['find']({…})` each reach exactly what
  their dotted spellings reach. Six gates across three plugins compared
  `property.name` first.

  `no-log-injection` also carried two arms for the same question — an Identifier
  branch and a `staticString` fallback — where `propertyName` answers both.

  A test had pinned `container['logger']` as an unresolvable receiver; it holds
  the same logger, and the same unescaped username reaches the same log line.

- **🐛 Fix** — deep-link, CORS, IAM and state-mutation gates read a subscripted member

  `Linking['openURL'](event['url'])`, `res['setHeader']('Access-Control-Allow-Origin', '*')`,
  `registry['create'](payload)` and `this.state.items['push'](x)` each do exactly
  what their dotted spellings do. Seven gates across three plugins compared
  `property.name` before asking what the property was.

  Two more tests had pinned the miss — one describing the guard ("property is not
  an Identifier"), the other the notation ("computed callee property").

- **🐛 Fix** — MIME, helmet, TLS and stream gates read a subscripted member

  `file['type']`, `form['append'](k, file)`, `app['use'](helmet())`,
  `mongoose['connect'](uri)` and `fs['createReadStream'](p)` each do exactly what
  their dotted spellings do. Seven gates across four plugins compared
  `property.name` before asking what the property was.

  `require-tls-connection` had pinned `mongoose['connect'](uri)` as valid on the
  grounds that "methodName is null" — it opens the same connection with no TLS,
  and the rule now offers the same `{ tls: true }` repair it offers the dotted
  form.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.0`

## 2.1.1

### Patch Changes

- **🐛 Fix** — Add an install-size badge to the README prelude, linking to each package's packagephobia page. npm renders the README from the last publish, so a badge only appears on npmjs.com after a release.

  Install size rather than bundle size: bundlephobia measures a browser bundle,
  and nobody bundles an ESLint plugin into one, so the number would describe no
  real cost. It was also returning `429` for every package, `react` included.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.2`

## 2.1.0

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

- **✨ Feature** — **✨ Feature** — `no-sensitive-indexeddb` gains `sensitiveTerms`

  `additionalPatterns` could only GROW the sensitive-term list. That is the wrong
  shape for a guess: you could add forever and never stop the report on a word we
  picked wrongly. If your `token` is a lexer token, or your `secret` is a game
  mechanic, adding terms does not help — you need to remove ours.

  `sensitiveTerms` REPLACES the default vocabulary:

  ```json
  "browser-security/no-sensitive-indexeddb": [
    "error",
    { "sensitiveTerms": ["contrasena", "clave", "sesion"] }
  ]
  ```

  `additionalPatterns` still works and is unchanged; the two answer different
  questions — "we also call it X" and "we do not call it Y".

  Not replaceable, deliberately: the bearer-credential half matches the HTTP
  Authorization scheme and the JWT shape (RFC 6750, RFC 7519). Those are
  published formats, so `accessTokens` is still reported with the vocabulary
  emptied.

- **✨ Feature** — **✨ Feature** — `no-incomplete-url-sanitization` gains `urlNameWords`

  The rule decided a value was a URL partly from its NAME, against a fixed
  English regex: `url|uri|href|host|origin|domain|referrer|endpoint|link`. That
  list is one of two independent kinds of evidence — the other is taint — so it
  widens recall rather than deciding alone, which is exactly why it needed to be
  replaceable. A codebase whose URL variable is `endereco` got nothing from it
  and had no way to ask; a `linkedList` was caught by `link`.

  `urlNameWords` REPLACES the default:

  ```json
  "browser-security/no-incomplete-url-sanitization": [
    "error",
    { "urlNameWords": ["url", "endereco", "enlace"] }
  ]
  ```

  Default is unchanged, so nothing moves unless you set it.

  What stays hardcoded, and now says why: the passthrough methods are
  `String.prototype` (ECMAScript) and the host labels are IANA TLDs. Those are
  published names, not our guess at yours.

### Patch Changes

- **🐛 Fix** — **🐛 Fix** — `no-innerhtml` missed three receiver shapes

  Found by running the rule against code written specifically to break it, and
  pinned by a case that fails on the unfixed rule.

  `ChainExpression`, `LogicalExpression` and `ConditionalExpression` receivers
  went unreported, so `el?.innerHTML = x` and `(a || b).innerHTML = x` were
  silently allowed.

  One finding from the same pass turned out to be the rule being RIGHT:
  `DOMPurify?.sanitize(h) ?? h` really does hand the raw payload to `innerHTML`
  when the module is absent. That is recorded as a decoy, not fixed.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.0`

## 2.0.7

### Patch Changes

- **🐛 Fix** — lock and document the W3C XML namespace exemption in `no-http-urls` and `detect-mixed-content`.

  The spec-frozen namespace identifiers — `http://www.w3.org/2000/svg`,
  `http://www.w3.org/1999/xhtml`, `http://www.w3.org/1999/xlink`,
  `http://www.w3.org/XML/1998/namespace`, `http://www.w3.org/2000/xmlns/` — are
  opaque strings compared byte-for-byte, never fetched, so neither CWE-319 nor
  mixed content applies. The 1.x line reported them (hit in the wild on SVG
  export code passing them to `createElementNS`); 2.x already exempts them via
  the namespace-authority host allowlist and the subresource-position predicate.
  This release pins every identifier in both shapes (bare literal and
  `createElementNS` argument) with regression locks in both rules, and names the
  exemption in both rule docs.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.4`

## 2.0.6

### Patch Changes

- **🐛 Fix** — two more false positives, found by rescanning after the last batch shipped.

  `require-csp-headers` matched the method name `render` on any receiver.
  `nunjucksEnv.render(template, data)` returns a string; only `res.render(view)`
  emits a response. On ministryofjustice/hmpps-arns-assessment-platform-ui that
  was 31 reports — every Nunjucks component module and every component test — in
  a repository that already sets a nonce-based CSP in middleware. Gated on the
  receiver, and the rule now takes `skipTestFiles`, which covered 29 of the 31.
  Down to 3.

  `no-missing-authentication` treated `app.get('port')` as a route. Express
  overloads the name: one argument reads a setting, two or more registers a
  route. `app.listen(app.get('port'), …)` was reported as an unauthenticated
  endpoint. A route always has a handler after its path, so the arity test is
  exact — and the `app.route(path).get(handler)` chained form, where the path
  comes from the previous call, keeps reporting.

- **🐛 Fix** — `no-improper-sanitization` reported through a `satisfies` wrapper.

  The `ArrayExpression` fix in the previous release shipped with a unit test using
  a bare array, which passed — while the file that produced the finding still
  reported twice, because its payload carries `satisfies Block[]`. The climb that
  decides whether a literal is developer-authored stopped at the TypeScript
  wrapper, so the literal fell back to a check that asks only whether it contains
  a dangerous character, and an apostrophe in `"You don't have permission to
  write to this resource"` reported again.

  `satisfies`, `as`, `!` and angle-bracket assertions are now transparent in both
  the climb and the safety test. Markup underneath a wrapper still reports.

  `no-unsafe-deserialization` treated `x.eval(…)` on any receiver as a JavaScript
  code-execution sink. `client.eval(luaScript, 1, key, …)` is Redis EVAL — Lua,
  on the server, compiling nothing here — and it was the only finding in all of
  animir/node-rate-limiter-flexible. The Identifier branch already restricted
  `eval` and `Function` to globals; the member branch now does too. A member
  `deserialize` is still dangerous on any receiver.

  `no-toctou-vulnerability` reported `if (!existsSync(dir)) mkdirSync(dir, {
  recursive: true })`. `recursive` means the call does not throw when the
  directory already exists, so losing the race is not an error, and `mkdir`
  writes no content — a substituted symlink makes it a no-op rather than a
  mutation landing on the attacker's name. Seven findings on
  nightscout/cgm-remote-monitor, all of this shape, where the remedy the message
  asks for is the code already written. Non-recursive `mkdirSync(dir)` throws
  EEXIST, so its guard is load-bearing and it still reports.

  `no-unencrypted-transmission` honoured `allowInTests` for template literals but
  not for plain string ones, so `"redis://localhost:6379"` in a spec file was
  reachable by neither that option nor the loopback exemption — which is
  scheme-gated on purpose, because a `mongodb://` string carries credentials that
  survive a host swap. Twenty-one findings on moleculerjs/moleculer. Loopback in
  a test file is now exempt on any scheme when the consumer opts in; a real host
  in a test file, and loopback in production code, both still report.

  `no-unsafe-buffer-alloc` cleared a covering write only when the allocation
  landed in a `const` declarator. Protocol code allocates inside a branch and
  assigns to a binding declared above it — `geoBuff = Buffer.allocUnsafe(9 + size)`
  — which the analysis never inspected: 38 findings on
  mariadb-connector-nodejs, every one a fully-written buffer. The assignment form
  is now resolved too, counting only references after the allocation so a write
  belonging to the previous value cannot clear this one. A loop writing
  `buf[i] = …` at a moving index is also recognised as covering, which is the
  same walk `writeUInt8(v, pos)` performs.

  `no-disabled-certificate-validation` takes `skipTestFiles`: an integration test
  against a local server with a self-signed certificate has no other way to
  connect, and all 21 findings on mariadb-connector-nodejs were under `test/`.
  Its sibling `no-self-signed-certs` deliberately does NOT — it already owns the
  decision through `allowInTests`, and `skipTestFiles` runs before `create()`,
  which would make that option dead.

  `no-xpath-injection` matched `[@` as an unambiguous XPath marker. Objective-C
  dictionary subscript is spelled the same way, and a code generator emits it as
  a string: `bodySnippet += indent + 'if (param[@"fileName"]) {\n'` drew four
  CWE-643 findings on postmanlabs/postman-code-generators, in a repository with
  no XPath library and no XPath API call. An attribute predicate names the
  attribute right after the `@`, so the marker now requires a name or `*`.

  `no-hardcoded-credentials` reported `__PYTHON#%0True__`. A dunder-delimited
  value is a slot a generator substitutes later — the same argument the rule
  already makes for `{{API_KEY}}` and `${SECRET}` — and the same repository
  declares `trueToken`, `falseToken` and `nullToken` that way in three files.

  `no-fail-open-auth` reported an empty catch that leaves the caller denied.
  `let token = null; try { token = verifyJWT(…).accessToken } catch (err) {}`
  followed by `if (token) { …grant…; return }` and a deny path below it is closed:
  the variable is still falsy, and the gate that reads it returns without
  granting. Verified on nightscout/cgm-remote-monitor. The corpus case that must
  stay reported has the same opening and then runs the privileged work with
  nothing branching on the variable — the difference is a guard that reads it and
  leaves, which is now what the rule looks for.

  `no-unsafe-buffer-alloc` read only the `const buf = Buffer.allocUnsafe(n)`
  spelling when deciding whether a buffer is covered before it is read. The
  assignment form — `buf = Buffer.allocUnsafe(n)` onto a binding declared above —
  resolved to nothing, so a fill that covers the whole buffer was invisible and
  the allocation reported anyway. A write at a computed index inside a loop now
  counts as covering, on the same evidence the rule already accepts for
  `writeInt32LE(value, position)`.

  `no-disabled-certificate-validation` had no test-file handling at all, unlike
  its sibling `no-self-signed-certs`, which owns the decision through
  `allowInTests`. It now skips test files.

  `no-graphql-injection` counted every `${…}` in a GraphQL template as unsafe
  interpolation, including the composition idiom every client teaches:
  `${MENU_FRAGMENT}` under a selection set, `${CART_QUERY_FRAGMENT}` at the end
  of a mutation. Fifty-three findings on Shopify/hydrogen, more than any other
  rule on any target scanned. An interpolated identifier is exempt when it
  resolves to a single never-rewritten `const` whose initialiser is itself a
  GraphQL template — `as const` included. A parameter, an import, a reassigned
  binding and an uninitialised one all still report, because none of them
  resolves to anything knowable. Measured on hydrogen: 53 findings to 30.

  `no-xxe-injection` treated `@xmldom/xmldom`, `fast-xml-parser` and `xml2js` as
  parsers that can reach an external entity. A probe says otherwise — the same
  document with a `SYSTEM` entity pointed at a local file returns `&xxe;`
  unresolved, `External entities are not supported`, and a parse error
  respectively. `xpath` was on the list too, and it parses nothing at all. Those
  four no longer raise the untrusted-input finding on their own; a deliberately
  enabled entity-expansion option still reports on any of them, and
  `libxmljs`, `libxmljs2`, `node-expat` and `xml2json` are unchanged. Thirty-one
  findings on nasa/earthdata-search, nine on refactoringhq/tolaria, five on
  aws/aws-toolkit-vscode.

  `no-math-random-crypto` reported the fallback arm of a function that reaches
  for a CSPRNG first:

  ```js
  if (window.crypto && window.crypto.getRandomValues) { … return … }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  ```

  That is IGNF/cartes.gouv.fr-entree-carto — the French national geoportal, and
  one of our own adopters. The author already knows; reporting the `else` arm of
  code that does the right thing whenever it can tells them nothing they have not
  written down. A `getRandomValues`, `randomBytes`, `randomUUID`, `randomFillSync`
  or `generateKey` call earlier in the same function now exempts the fallback. The
  trade is stated rather than hidden: a function that draws a key from `crypto`
  and a token from `Math.random()` goes unreported, because the two are
  indistinguishable without following the values.

  `no-zip-slip` treated a bare `.extract()` on any receiver as archive
  extraction. `this.extract("id")` on an entity collection and
  `propagator.extract(context.active(), headers, getter)` in OpenTelemetry both
  matched — 22 findings on passbolt/passbolt_styleguide, an open-source password
  manager, and 3 on nioc/node-red-contrib-opentelemetry. Neither file contains
  the substring `zip`, `tar` or `archive` anywhere.

  The file-level archive-context guard did not save them, because it was
  circular: `isArchiveExtraction()` established the context that
  `isArchiveExtraction()` then relied on, so the call being judged was its own
  evidence that the file handles archives. Context now comes only from a name
  that means an archive, and the four verbs that are ordinary English —
  `extract`, `extractAll`, `unzip`, `untar` — need a receiver that names one.
  `extractAllTo` and `extractArchive` belong to adm-zip, collide with nothing,
  and still match on sight. Both real shapes are pinned as valid cases.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.3`

## 2.0.5

### Patch Changes

- **🐛 Fix** — `no-http-urls` no longer reports test material or bare scheme strings. ([#671](https://github.com/ofri-peretz/eslint/pull/671))

  Measured across four large public repositories (GoogleChrome/lighthouse,
  getsentry/sentry-javascript, adobe/helix-cli, sveltejs/kit) this rule drew 328
  of the 665 findings between them, and 295 of its 328 were inside test suites,
  smoke-test definitions and integration fixtures. A smoke test named
  `redirects-http` cannot be written without an `http://` URL, and a
  mixed-content fixture exists precisely to hold one, so the rule now sets
  `skipTestFiles`.

  It also stops reporting a bare scheme with no authority. `['http://',
  'https://', 'data:']` is a table for classifying URLs rather than a URL, and
  the diagnostic it produced — `Hardcoded HTTP URL detected: "http://"` — named
  no host and suggested no fix.

  Total on those four repositories: 671 findings before, 369 after.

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

## 2.0.4

### Patch Changes

- **🐛 Fix** — `no-http-urls` no longer reports test material or bare scheme strings. ([#666](https://github.com/ofri-peretz/eslint/pull/666))

  Measured across four large public repositories (GoogleChrome/lighthouse,
  getsentry/sentry-javascript, adobe/helix-cli, sveltejs/kit) this rule drew 328
  of the 665 findings between them, and 295 of its 328 were inside test suites,
  smoke-test definitions and integration fixtures. A smoke test named
  `redirects-http` cannot be written without an `http://` URL, and a
  mixed-content fixture exists precisely to hold one, so the rule now sets
  `skipTestFiles`.

  It also stops reporting a bare scheme with no authority. `['http://',
  'https://', 'data:']` is a table for classifying URLs rather than a URL, and
  the diagnostic it produced — `Hardcoded HTTP URL detected: "http://"` — named
  no host and suggested no fix.

  Total on those four repositories: 671 findings before, 369 after.

## 2.0.3

### Patch Changes

- [#651](https://github.com/ofri-peretz/eslint/pull/651) [`64212a6`](https://github.com/ofri-peretz/eslint/commit/64212a6ec3268a0fffefbf15f9353bf4457538ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - A flag is not a credential.

  `no-jwt-in-storage` reported `sessionStorage.setItem(AUTO_SSO_ATTEMPTED_KEY, '1')`
  — a flag meaning single sign-on had already been attempted once. The key names
  `auth`, so the key heuristic fired; the value is the string `"1"`.

  Found on IGNF/cartes.gouv.fr-entree-carto, a French government mapping site that
  runs this plugin. It was one of five false positives that repository's maintainers
  were being shown.

  The key half of this rule is a heuristic by design — it reports because the key
  names a credential, not because it saw one. That is the right default and it stays.
  What it cannot survive is a value the code writes in front of it: nobody stores a
  JWT as `"1"`. A literal boolean, number, or one of the words that spell them
  (`true`, `false`, `yes`, `no`, `on`, `off`, `null`, `undefined`) is now proof the
  value is not a bearer credential, whatever the key is called.

  Deliberately narrow. A short opaque string like `'a1b2c3'` is NOT exempt, because
  that could be a real secret and the exemption has to be unarguable rather than
  generous. The value check still runs first, so a literal JWT reports however
  innocuous the key is spelled.

## 2.0.2

### Patch Changes

- [#635](https://github.com/ofri-peretz/eslint/pull/635) [`0d30b1c`](https://github.com/ofri-peretz/eslint/commit/0d30b1c1b900c4664b7f67aebb87c6e5ee9f6bf4) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Four false positives found by scanning nineteen open-source repositories.

  Round two of the adoption loop, every finding read in source before it was
  judged. Each of these reported correct code as a vulnerability.

  - `node-security/detect-eval-with-expression` and
    `secure-coding/no-unsafe-deserialization` treated an imported `Function` as the
    `Function` constructor. `Function` from `aws-cdk-lib/aws-lambda` is an AWS
    Lambda construct that deploys a handler and compiles nothing, so
    `new Function(this, id, { runtime: Runtime.PYTHON_3_11 })` — how every CDK
    stack declares a lambda — was a code-execution finding. Thirty of them in one
    6 KLOC library. All three report paths now resolve the identifier through the
    scope analyser; an unresolved identifier still reports, because that is what
    being the global means.
  - `browser-security/no-credentials-in-query-params` reported the shape RFC 6749
    §2.3.1 prescribes: `body: \`client_id=${id}&client_secret=${s}&token=${t}\``,
    OAuth 2.0 sending credentials the way the spec says to. A query string and a
    form-encoded body are the same characters, so the exemption is positional — a
    `body`/`data`/`form`property value, or a`URLSearchParams` argument. The same
    string in a URL still reports.
  - `secure-coding/no-improper-type-validation` reported the correct null-safe
    idiom `typeof x == 'object' && x !== null`, because its `typeof` arm accepted
    only `===`/`!==` and the loose spelling fell through to the type-juggling arm.
    Both operators now reach the `typeof` arm, which also gains recall: an
    unguarded `typeof x == 'object'` reports the right message instead of the
    wrong one. The rule also leaves the `owasp-top-10` preset, where its
    loose-equality arm — 126 findings across 78 KLOC — re-reported `eqeqeq` under
    a security banner, the same reason `no-insecure-comparison` left it. A new
    `checkLooseEquality: false` keeps the three structural arms without it.

  Adds `benchmarks/fp-gate/`, a corpus of code read by hand and confirmed benign,
  mostly lifted verbatim from real repositories with provenance recorded. A rule's
  own fixtures only contain code that already looks like its target domain, which
  is why none of these were caught: every `require-algorithm-whitelist` fixture
  names the receiver `jwt`. The gate ratchets, and aborts rather than report a
  partial count when a plugin fails to load.

- Updated dependencies [[`3854526`](https://github.com/ofri-peretz/eslint/commit/38545268c6028267787a1cb7c0a7e065babad99c), [`16bae7b`](https://github.com/ofri-peretz/eslint/commit/16bae7ba0451ed19757231be60b8ed88abb35d9e), [`5e0e029`](https://github.com/ofri-peretz/eslint/commit/5e0e029acc7ad5877c915d56bea5f4f707983fe6), [`d81469f`](https://github.com/ofri-peretz/eslint/commit/d81469fa2921043b44b1f042e23cb9148ae72c04), [`a22fd9b`](https://github.com/ofri-peretz/eslint/commit/a22fd9b7755f3988739f9d67a7c209b77836612a), [`6f9124e`](https://github.com/ofri-peretz/eslint/commit/6f9124e5e29a7cf7c5e0dde3127bcf219c1538d7)]:
  - @interlace/eslint-devkit@1.17.0

## 2.0.1

### Patch Changes

- [#589](https://github.com/ofri-peretz/eslint/pull/589) [`89f4b6d`](https://github.com/ofri-peretz/eslint/commit/89f4b6d5cfda758e49be299ceed1aa32c490e65c) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-insecure-redirects` no longer reports a page reloading itself.

  ```js
  window.location.assign(window.location.href);
  ```

  CWE-601 is redirection to an _untrusted site_. Navigating to the URL the
  document is already on cannot move the user anywhere, so there is no site to be
  untrusted and an attacker gains nothing they do not already have. Found on the
  pinned corpus in okta-signin-widget, under a comment saying exactly what it is:
  "Load the current page URI again to get a new state token".

  `location.href` remains an untrusted read everywhere else — a URL carries
  attacker-controlled query and hash — which is why the shape reached the report.
  The exemption compares the printed receiver, so it holds only for the **same**
  Location: `top.location.href` and `window.location.hash` both still report, and
  both are pinned as FN guards alongside the canonical `?next=` open redirect.

  Covers the assignment spelling too. Verified on the pinned corpus: this rule
  drops from 1 finding to 0, total 41 → 40.

## 2.0.0

### Major Changes

- [#574](https://github.com/ofri-peretz/eslint/pull/574) [`79f480f`](https://github.com/ofri-peretz/eslint/commit/79f480f21e369d0fec45985d33d4080b6989980d) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Remove schema options that were never read

  About two dozen options were declared in `meta.schema`, documented, and read by
  nothing in `create()` — in any revision `git log -S` can reach. Because each
  rule sets `additionalProperties: false`, a consumer who configured one got no
  validation error either: the option validated cleanly and did nothing.

  **This is a breaking change for anyone who set one.** Removing them turns a
  silent no-op into a config error, which is the point — the alternative is
  leaving options that look like the escape hatch you reach for when a rule is
  noisy, and are not.

  Three worth naming, because they read exactly like that escape hatch:

  - `secure-coding/no-improper-sanitization` — `trustedLibraries`
  - `secure-coding/no-improper-type-validation` — `safeTypeCheckFunctions`
  - `secure-coding/no-electron-security-issues` — `allowInDev` (promised the rule
    would stand down in dev builds; it never did)

  Also removed: `prefer-native-crypto.severity` and `no-cryptojs.severity`
  (unimplementable — ESLint takes severity from the config entry),
  `detect-child-process.strategy`, `detect-non-literal-fs-filename.allowedExtensions`,
  `no-clickjacking.trustedSanitizers`, and
  `require-postmessage-origin-check.trustedOrigins`.

  Several were implemented rather than deleted, where the rule could honour them:
  `no-dynamic-require.allowPatterns`, `no-toctou-vulnerability.fsMethods` (whose
  advertised default was also wrong — three methods where the code had six), and
  `no-buffer-overread.trustedSanitizers` (which was being handed the buffer
  _access_ when the finding is about the _index_).

  If you have one of the removed options in your config, delete it. It was not
  affecting your results.

- [#574](https://github.com/ofri-peretz/eslint/pull/574) [`79f480f`](https://github.com/ofri-peretz/eslint/commit/79f480f21e369d0fec45985d33d4080b6989980d) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Rules now say only what they proved

  This release is a quality pass, not a feature release. Every change below was
  driven by measuring the rules against **20 real repositories, 21,394 files,
  3.10M lines** — not against our own fixtures, which is where the defects had
  been hiding.

  ## Half of `detect-object-injection`'s output could not be the weakness it named

  The rule reports CWE-1321, prototype pollution. **49% of its findings were
  reads**, and a read cannot pollute a prototype:

  ```js
  const o = {},
    k = '__proto__';
  const v = o[k]; // Object.prototype unchanged
  ```

  That is executed, not argued — there is no key, no object and no runtime where
  evaluating `obj[k]` as an expression writes anything. Reads are no longer
  reported, **except** where the value is invoked: `const h = handlers[k]; h()`
  is a read, and `{"action":"constructor"}` hands you the Object constructor.

  **14,910 findings → 5,751**, with recall proven intact — 100% F1 and 100%
  Youden's J against the rule's corpus, unchanged before and after.

  A read of an attacker-chosen key can still disclose something it should not.
  That is CWE-200, a different weakness, and reporting it under a CWE-1321 message
  told you the wrong thing.

  ## `detect-non-literal-regexp` stopped claiming a vulnerability it cannot decide

  Every one of its findings reported `issueName: 'ReDoS vulnerability'`. The rule
  establishes that a pattern is not a literal. Catastrophic backtracking is a
  property of an automaton and needs one to decide — `no-redos-vulnerable-regex`
  decides it with `recheck`, an independent oracle, at 98.1% precision.
  `new RegExp(escapeRegExp(name))` is not a literal and cannot backtrack;
  `/(x+x+)+y/` is a literal and does.

  **Breaking:** the messageId is now `runtimeDecidedPattern`. If you key on
  messageIds in a formatter, SARIF pipeline or CI check, update it. The message
  states what was established and names the two rules that decide what it cannot.

  Also removed: a table that matched `**`, `++` and `??` **as text in your source**
  and escalated findings to CRITICAL on that basis. It never changed the verdict,
  only the severity, on a textual guess at the one thing this rule proves nothing
  about.

  ## Recall: three spellings reached `RegExp` past both regex rules

  Found by attacking the rules deliberately rather than by waiting for a bug
  report. All three were silent in `detect-non-literal-regexp` **and**
  `no-redos-vulnerable-regex`:

  ```js
  const { RegExp: R } = globalThis;
  new R(p); // destructured intrinsic
  class My extends RegExp {}
  new My(p); // subclassed
  Reflect.construct(RegExp, [p]); // constructed reflectively
  ```

  **Cost: zero.** Both rules report exactly what they reported before across all
  3.10M lines. Coverage against evasion, bought at no additional noise.

  The same pass narrowed a clone exemption that was too generous:
  `new RegExp(re.source, re.flags)` is exempt only when the file can see that
  `re` is a regex. Any object can carry `.source` and `.flags`, and
  `JSON.parse(body)` is one.

  It also stopped reporting a pattern read from a frozen table — the shape this
  rule's own documentation recommends as the safe alternative:

  ```js
  const PATTERNS = { email: '^[a-z]+@[a-z]+$' } as const;
  new RegExp(PATTERNS.email);       // no longer a finding
  ```

  `const` prevents rebinding and not mutation, so the table is only trusted when
  nothing in the file writes through it. `PATTERNS.email = req.body.p` anywhere,
  even in another function, puts it back in play. Computed lookups —
  `PATTERNS[key]` — still report, because the key is chosen at runtime.

  ## `detect-non-literal-fs-filename` no longer calls a constant a traversal

  `fs.readFileSync('/etc/shadow')` reported under CWE-22 path traversal, advising
  `path.basename()`. Nothing is traversed and nothing is attacker-steered; you
  cannot basename a constant into safety. A hardcoded path is now a finding only
  if it actually contains a `..` segment.

  "A program reads a sensitive location" is a real concern, and a different one —
  it needs its own message and CWE rather than borrowing this rule's.

  ## `allowInTests` no longer depends on where your repo is checked out

  Ninety-eight rules each carried their own copy of
  `/\.(test|spec)\.(ts|tsx|js|jsx)$/`. They now share one predicate, so the answer
  cannot drift between rules or change with the path a file happens to sit at.

  `no-privilege-escalation` and `no-missing-authentication` gain a
  `testFilePattern` option for projects whose test layout differs. Unset — the
  default — the shared predicate decides.

  ## How the claims above are checked

  Precision and recall numbers come from head-to-head runs against the
  corresponding upstream rules on a shared corpus, and every behaviour change is
  measured on the 20 repositories before and after. Where a claim could not be
  settled by analysis it was settled by execution: the prototype-pollution probe
  runs on Node 24, and the regex-clone claim is confirmed by `recheck` returning
  the same verdict for a pattern and its copy.

  Two things are recorded rather than fixed, because we would rather name a limit
  than paper over it: recognising an escaped interpolation
  (`new RegExp(escapeRegExp(x))`) requires knowing what a function returns, which
  is interprocedural analysis these rules do not do; and
  `detect-non-literal-fs-filename` has an unresolved question about whether a
  hardcoded path to a sensitive location is a finding at all.

### Minor Changes

- [#574](https://github.com/ofri-peretz/eslint/pull/574) [`79f480f`](https://github.com/ofri-peretz/eslint/commit/79f480f21e369d0fec45985d33d4080b6989980d) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Rules decide by evidence, and every vocabulary is now an option

  A large sweep replacing name-substring inference with resolved evidence, and
  exposing the word lists that remained as configurable options with explicit
  defaults.

  **Expect new findings on code that was previously silent.** These are rules
  shipping at `error` in `recommended`, so this will surface in consumer repos.
  The findings are not new bugs in your code; they are shapes the rules could not
  previously see.

  ## What will newly report

  The largest single source is `secure-coding/no-sql-injection`, where a function
  parameter is now treated as a caller-supplied inlet by default
  (`treatParametersAsUntrusted`, default `true`). Before, a taint root had to be
  visible in the same file, so the commonest real shape in a codebase —

  ```js
  export function search(term) {
    return db.query(`SELECT * FROM items WHERE name LIKE '%${term}%'`);
  }
  ```

  — was silent. Set `treatParametersAsUntrusted: false` to restore the old
  behaviour.

  Also newly detected across the ecosystem: SQL assembled by a local helper and
  then executed (arguments are now bound across the call boundary); `+=` append
  builders and `Array#join`; the driver query-config object
  (`db.query({ text, values })`); big-endian `Buffer.read*BE` readers, which is
  what a network protocol parser actually uses; `req.headers['x'] || ''`, which
  previously terminated the taint walk; uppercase URL schemes (`HTTP://`,
  `WS://`), which evaded three rules and one autofix; and `window.fetch` /
  `self.fetch` / `globalThis.fetch`, the last of which is the only spelling
  available inside a Worker.

  ## What will stop reporting

  False positives that decided from a spelling. Among the measured ones:
  `if (passengers.length >= 4)` reported as a weak password requirement;
  `localStorage.getItem("recipe-casserole-draft")` as client-side auth logic
  (`role` ⊂ `casserole`); `carpoolClient.query('BEGIN')` — a ride-sharing API — as
  a transaction on a pg Pool; `poolClient.query('BEGIN')`, which is the
  _remediation_; `const PARAM = "static"` as an unescaped URL parameter; and
  `<link rel="canonical">` as mixed content, which every SSR app has.

  `postgresql-security/prevent-double-release` no longer infers release state from
  a flag's spelling, so it stops flagging a correct guard named `settled` and
  starts catching a genuine double release guarded by a flag that is never
  assigned.

  ## New options

  Every vocabulary that decides a report is now an option with an explicit default
  matching the previous behaviour exactly, in both `defaultOptions` and
  `meta.schema`, with an `additional*` variant where extending rather than
  replacing is the common case. Sets that are a fixed API surface rather than a
  vocabulary — Node's `createCipheriv`, the Service Worker `Cache` write methods,
  CSP directive names, IANA media types, the ldapjs call signature — are
  deliberately **not** configurable: making them so would let a consumer silence a
  rule on precisely the shapes it exists to find.

### Patch Changes

- Updated dependencies [[`79f480f`](https://github.com/ofri-peretz/eslint/commit/79f480f21e369d0fec45985d33d4080b6989980d)]:
  - @interlace/eslint-devkit@1.16.1

## 1.4.1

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

## 1.4.0

### Minor Changes

- [#560](https://github.com/ofri-peretz/eslint/pull/560) [`1f5aa42`](https://github.com/ofri-peretz/eslint/commit/1f5aa42002a19dcb854a6342c79a6de0b99c9075) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - 100% drop-in parity with `eslint-plugin-security`, and twelve false-positive fixes.

  Parity against the incumbent's own RuleTester suite reaches 51/51 live cases.
  `detect-non-literal-fs-filename` now reports a path composed from an unresolvable name
  such as a template interpolation or a `path.resolve` argument, while `__dirname`-rooted
  constant paths stay silent.

  False positives removed, each found by hand-reading findings on 20 open-source projects and
  each locked with a test that fails on the unfixed rule:

  - `no-missing-authentication` no longer treats path-less `app.use(helmet())` as a route
    handler, and ships a default public-route allowlist so login, password-reset and health
    endpoints are not reported. It also no longer writes `console.log('DEBUG MSG:')` to stdout,
    which corrupted the JSON and SARIF formatters for anyone using `ignorePatterns`.
  - `detect-object-injection` no longer reports a computed read off a `const` object literal —
    the closed allowlist is the documented fix for this CWE.
  - `no-http-urls`, `no-insecure-websocket` and `no-unencrypted-transmission` exempt loopback
    and RFC 2606 reserved domains through one shared helper. `mongodb://user:pass@localhost`
    still reports.
  - `no-insecure-comparison` no longer treats a comparison against a boolean, `null` or
    `undefined` literal as a timing attack.
  - `no-format-string-injection` requires an actual format specifier and no longer double-reports.
    It also gains a fix: `console.log(userText, secret)` is now detected, because Node runs the
    first argument through `util.format` whenever more arguments follow.
  - `no-directive-injection` recognises a sanitizer call as the fix rather than the defect.
  - `require-csp-headers` recognises helmet; `no-missing-security-headers` no longer fires on a
    scope that only sets transport or caching headers.
  - `no-graphql-injection` requires a selection set to name a field.
  - `no-unsafe-regex-construction` no longer reports a RegExp clone.

  `browser-security/no-clickjacking` is deprecated and has been removed from `recommended`. It
  remains exported; enable it explicitly if you still want it.

  Every rule now ships a documentation page (121/121).

## 1.3.2

### Patch Changes

- [#555](https://github.com/ofri-peretz/eslint/pull/555) [`485f3ec`](https://github.com/ofri-peretz/eslint/commit/485f3ecdd86a1085eb893ee711322582ca58187f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix a command-injection false negative, repair every rule's documentation link, and close the
  detection gaps measured against eslint-plugin-security's own test suite.

  **Security fix (`node-security/detect-child-process`).** `containsDynamicStrings` matched on
  node types and let `MemberExpression`/`CallExpression` fall through to "not dynamic", so
  `exec(req.query.cmd)` was silently skipped whenever `allowLiteralStrings: true` was set — a
  false negative on the exact input shape the rule exists to catch. It now asks whether the
  argument is provably constant instead, which also stops `const CMD = 'ls'; exec(CMD)` from
  reporting.

  **Every rule documentation link returned 404.** Rules inherited a placeholder URL pointing at
  `packages/eslint-plugin/docs/rules/<name>.md`, a path that has never existed, so every "see
  docs" link in every IDE, CI annotation and SARIF file was broken. `withCanonicalDocsUrls()`
  now stamps the canonical `eslint.interlace.tools` URL at plugin-export time, locked per package.

  **New devkit primitives.** `isStaticExpression()` (scope-aware constant folding, with a
  `treatConstAsStatic: false` escape hatch) and `resolveModuleBinding()` (resolves a value back
  to its source module through `node:` prefixes, chained requires, renamed destructuring,
  sub-namespaces and configurable drop-ins like `fs-extra`).

  **New rules and coverage.**
  - `secure-coding/no-bidi-characters` — Trojan Source / CWE-1007, with a removal suggestion.
  - `secure-coding/detect-object-injection` now catches the prototype-polluting copy loop
    (`for (const k in source) target[k] = source[k]`) when the source is a function parameter,
    suppressing the generic report so it adds no duplicate findings.
  - `node-security/detect-non-literal-fs-filename` covers the ~19 path-taking `fs` methods the
    list omitted (`open`, `rename`, `copyFile`, `symlink`, …) and resolves bindings the
    namespace tracker missed. `realpath` and `exists`/`watch` are deliberately excluded —
    canonicalisation is the documented mitigation, not a sink.
  - `node-security/detect-child-process` handles `node:child_process`, chained
    `require('child_process').exec()`, and a bare `require('child_process')`.
  - `browser-security/no-innerhtml` adds the `srcdoc` sink.

  **Packaging.** All three plugins now export `./package.json`, which tooling needs for version
  detection.

  **Two verdicts that were sharing one branch.** `detect-non-literal-fs-filename` and
  `detect-child-process` treated "declared nowhere" and "resolved, but not provably constant"
  as the same unresolved answer. They are not the same:

  ```js
  fs.readFile(filename); // `filename` bound nowhere — now reports
  function read(p) {
    return fs.readFile(p);
  } // a parameter — stays quiet
  ```

  A free variable (`ref.resolved === null`, the scope analyser's own verdict) admits no local
  reasoning at all, so it reports. Anything that resolves keeps the behaviour introduced when
  these rules were inverted to report reachable taint — the rollup configs, glob enumerations
  and thin fs facades that made up 105 of 113 adjudicated findings stay silent.

  **A false negative in taint provenance.** `let c = 'ls'; c = req.query.c; exec(c)` answered
  `'ls'`, because only the declarator's initialiser was read. Provenance is now the last write
  before the use — not _any_ write, which inverts the error: `var mod = req.body.a; var mod =
  "fs"; require(mod)` loads `fs`, and reporting that is a false positive whose fix is already
  applied.

  **`process` is the operator, not a remote attacker.** `spawn(process.execPath, argv)` and
  `execFileSync(binTarget, ['--version'])` were reported as command injection while being the
  documented remediation for it. `process.argv`/`process.env` come from whoever launched the
  program, from a shell they already control — no lever for the two questions the no-shell path
  asks, both about reaching a binary you otherwise could not. `process` therefore no longer
  steers the no-shell path, and **still does steer the shell path**, where
  `execSync('rm -rf ' + process.argv[2])` splices a value into code. Both cases are pinned.

  Measured across 8 real repositories: 31 findings, unchanged from before these detection
  additions, with no rule over its budget.

- Updated dependencies [[`485f3ec`](https://github.com/ofri-peretz/eslint/commit/485f3ecdd86a1085eb893ee711322582ca58187f)]:
  - @interlace/eslint-devkit@1.15.0

## 1.3.1

### Patch Changes

- [#546](https://github.com/ofri-peretz/eslint/pull/546) [`bbc9845`](https://github.com/ofri-peretz/eslint/commit/bbc9845f2244732c4163835b87fd62d75557b879) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-credentials-in-query-params` no longer reports templates that merely contain
  the text `token=`.

  ```js
  outputDebug(
    `Loaded session for ${store}: token=${maskToken(session.accessToken)}`,
  );
  ```

  That is a debug log, not a URL, and the value is explicitly **masked** — wrong
  on both counts. Two causes:

  - The `TemplateLiteral` branch read `sourceCode.getText(node)`, which returns
    the template's own **source**, interpolations included. The characters of
    `${maskToken(session.accessToken)}` were part of the text being matched. The
    repo's standing rule is to match the AST, never printed source.
  - It required no `?` or `&` prefix, while the `Literal` branch did. That
    asymmetry was the bug: a literal needed `?token=`, a template matched a bare
    `token=` anywhere — including the `: token=` of a log line.

  Both branches now use the same test, over the static quasi text only, with each
  interpolation replaced by a placeholder so `?` and `token=` cannot be joined
  across a boundary.

  Measured on the 8-repo corpus: **11 findings → 1**, and that one is a genuine
  true positive (`okta/okta-signin-widget` `RouterUtil.js:34` puts a real token in
  a query string).

  `?stateToken=` is no longer matched by `?token=` — a longer parameter that ends
  in a sensitive name is a different parameter.

- [#546](https://github.com/ofri-peretz/eslint/pull/546) [`bbc9845`](https://github.com/ofri-peretz/eslint/commit/bbc9845f2244732c4163835b87fd62d75557b879) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-innerhtml` no longer treats every `.write()` call as a DOM XSS sink.

  ```js
  process.stdout.write(`Preview URL: ${previewUrl}`); // was reported as XSS
  socket.write(payload); // likewise
  res.write(chunk); // likewise
  ```

  `write` and `writeln` are DOM sinks only on a **document**. The method name
  alone is one of the most overloaded in JavaScript — `process.stdout`, `stderr`,
  sockets, HTTP responses, streams and buffers all have it — and matching on the
  name turned every CLI progress message into a cross-site-scripting finding.

  The rule's own comment said it was covering `document.write(...)`; the
  implementation never checked the receiver.

  Measured on the 8-repo corpus: **73 findings → 11**, and all 11 survivors are
  genuine DOM sinks (`el.innerHTML = …`, `outerHTML`, `insertAdjacentHTML`). 23
  of the removed findings were `Shopify/cli` writing to stdout.

  `document.write`, `window.document.write`, `iframe.contentDocument.write`,
  `el.ownerDocument.write` and the conventional `doc.write` all still report.
  `insertAdjacentHTML` keeps no receiver gate — nothing outside the DOM is
  called that.

- [#546](https://github.com/ofri-peretz/eslint/pull/546) [`bbc9845`](https://github.com/ofri-peretz/eslint/commit/bbc9845f2244732c4163835b87fd62d75557b879) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-http-urls` and `detect-mixed-content` no longer report XML namespace URIs
  or loopback origins.

  ```jsx
  <svg xmlns="http://www.w3.org/2000/svg" />; // was reported by BOTH rules
  const base = 'http://localhost:3000'; // was reported as mixed content
  ```

  **Namespace URIs are identifiers, not requests.** `http://www.w3.org/2000/svg`
  is compared byte-for-byte by the XML parser and never dereferenced, so it
  carries no transport risk — and "fixing" it to `https://` **breaks the
  document**, because the string no longer matches the namespace. That makes this
  worse than noise: the advice was actively harmful.

  It was also the single largest false-positive shape in the corpus — 29
  occurrences in `okta/okta-signin-widget` alone, reported by _both_ rules, so 58
  findings from one misunderstanding. Recognised two ways, either sufficient: a
  registered namespace-authority host, or an `xmlns` / `xmlns:*` attribute or
  property name whatever the host.

  **Loopback is a secure context.** Per the Secure Contexts spec a loopback
  origin is _potentially trustworthy_, so no browser blocks or flags
  `http://localhost:3000` from an HTTPS page. Calling it mixed content described
  behaviour that does not happen; every corpus hit was webpack dev-server or
  end-to-end fixture config. `no-http-urls` already had `allowedHosts` defaulting
  to localhost — `detect-mixed-content` had no options at all and now shares the
  same understanding.

  Measured on the 8-repo corpus:

  | Rule                   | Before | After |
  | ---------------------- | -----: | ----: |
  | `no-http-urls`         |     45 | **8** |
  | `detect-mixed-content` |     49 | **2** |

  The allowlist is by **host**, not substring: `http://cdn.example.com/w3.org/x.js`
  is still a real request and still reports, as does `http://localhost.evil.com`.

- [#537](https://github.com/ofri-peretz/eslint/pull/537) [`5979bf8`](https://github.com/ofri-peretz/eslint/commit/5979bf86d5985df0f2d45bc3f4519c56cb6d5bef) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Remove two vestigial package-level lockfiles that carried vulnerable transitive dependencies.

  These sat inside an npm-workspaces package where the root lockfile governs. They pinned
  `ajv@6.12.6` and `brace-expansion@1.1.12/2.0.2`, which carry a ReDoS and three DoS advisories.

  They were not reachable by any install path. `npm ci` from inside the package directory resolves
  against the root lockfile and installs the fixed `ajv@6.15.0` / `brace-expansion@2.1.4`; with
  `--workspaces=false`, or from a copy outside the workspace, `npm ci` fails outright because the
  files are stale enough to be internally inconsistent (they pin `@interlace/eslint-devkit@1.2.1`
  against a current `1.13.0`). `package-lock.json` is also excluded from published tarballs, so
  consumers never saw them either.

  The impact was on scanners, not installs: OSV reads lockfiles off disk regardless of npm's
  resolution rules, so these two files alone produced all 29 vulnerabilities in the OpenSSF
  Scorecard report while `npm audit` at the root stayed clean.

- Updated dependencies [[`d86a8d8`](https://github.com/ofri-peretz/eslint/commit/d86a8d8de3e6fa4c404192365a7aa66c9646233d)]:
  - @interlace/eslint-devkit@1.14.0

## 1.3.0

### Minor Changes

- [#409](https://github.com/ofri-peretz/eslint/pull/409) [`b59e984`](https://github.com/ofri-peretz/eslint/commit/b59e984f8f98dcb59e6bd5d4ef23a75376821d17) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Stop the source-specific sink rules double-reporting with the generic ones, and
  make each one actually check its own source.

  Measured on the shipped tarball, with `browser-security/recommended` and nothing
  else enabled, every source shape reported more than once at the **identical
  range**:

  | code                        | rules that fired                                                          |
  | --------------------------- | ------------------------------------------------------------------------- |
  | WebSocket → `innerHTML`     | `no-innerhtml` + `no-websocket-innerhtml`                                 |
  | WebSocket → `eval`          | `no-eval` + `no-websocket-eval`                                           |
  | `postMessage` → `innerHTML` | `no-innerhtml` + `no-postmessage-innerhtml` + `no-websocket-innerhtml`    |
  | FileReader → `innerHTML`    | `no-innerhtml` + `no-filereader-innerhtml`                                |
  | Worker → `innerHTML`        | `no-innerhtml` + `no-websocket-innerhtml` + `no-worker-message-innerhtml` |

  Two separate defects produced that table. The source rules gated on the _handler
  shape_ — `X.onmessage = fn` — and never on what `X` was, so they fired alongside
  the generic rule on the same value, and `no-websocket-innerhtml` fired on
  `postMessage` and Worker handlers too: a finding that said "WebSocket message
  data" and linked the WebSocket MDN page for code containing no WebSocket.

  New `@interlace/eslint-devkit` export `createPayloadResolver` resolves a
  handler's receiver back to its construction (`new WebSocket` / `new Worker` /
  `new SharedWorker` / `new FileReader`, plus the global receivers for
  `postMessage`). The ownership rule it enforces: **a source rule reports only what
  it can positively attribute; the generic rule reports everything else.** The two
  tests are complements, so exactly one rule reports any given value.

  An unresolvable receiver now falls to `no-innerhtml` / `no-eval` rather than
  being reported as a WebSocket. Nothing goes unreported — the finding moves rules,
  and its message stops claiming a provenance it cannot prove.

### Patch Changes

- [#427](https://github.com/ofri-peretz/eslint/pull/427) [`7d819f2`](https://github.com/ofri-peretz/eslint/commit/7d819f22b8c3e3f0457227eeea76eadc71fbb48e) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-clickjacking` no longer reports frame-busting as frame manipulation.

  The rule flagged its own recommended remediation. `requireFrameBusting` asks you
  to write a frame-buster; writing one then reported `frameManipulation`:

  ```js
  if (top != self) {
    top.location = self.location; // ← reported as clickjacking
  }
  ```

  The assignment is detected as manipulation with no check for the guard that
  encloses it. It now walks the AST for an enclosing `if` whose test compares two
  frame references (`top`, `self`, `parent`, `window.top`, `window.self`) and
  treats the assignment inside as the remediation it is.

  The old frame-busting detector matched printed source against fixed strings like
  `'top != self'`, so `top !=  self` and `top!==self` — the same program — did not
  match, and a comment containing the phrase did. That check is now structural;
  see the ratchet in `scripts/audit-gettext-classification.ts`.

  Naked redirects still report: `top.location = 'https://evil.test'`, and the same
  assignment gated on an unrelated flag or a call result rather than a frame
  comparison.

- [#407](https://github.com/ofri-peretz/eslint/pull/407) [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Correct the declared ESLint floor: `^8.0.0` → `^8.40.0`.

  `context.sourceCode` landed in ESLint 8.40. The shared devkit reads it without a
  fallback and 20 plugins read it directly, so on ESLint 8.0–8.39 the install
  resolved cleanly and then every rule threw
  `Cannot read properties of undefined (reading 'ast')` at lint time — npm reported
  nothing, because the manifest claimed the version was supported.

  Measured on 8.0.0 / 8.39.0 (throw on load) versus 8.40.0 / 8.57.1 / 9.0.0 /
  9.39.2 / 10.8.0 (all produce the expected finding). No runtime behaviour
  changes; this only makes the manifest match what the code can actually run.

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

- [#309](https://github.com/ofri-peretz/eslint/pull/309) [`237a6b0`](https://github.com/ofri-peretz/eslint/commit/237a6b03313e2ea935999ee84b2a6c8af33e50bc) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `meta.hasSuggestions` now matches what each rule actually emits.

  ILB-Remediation measured 27 rules where the declaration and the implementation
  disagreed: 22 declared `hasSuggestions: true` without ever passing `suggest:`
  to `context.report()` (IDE quick-fix menus advertising remediation that never
  arrives), and 5 emitted `suggest:` without the declaration (latent — ESLint
  throws on that combination as soon as one of those suggestions carries a real
  fixer).

  `eslint-plugin-mongodb-security` gains four real suggestions where the rewrite
  is mechanical:

  - `require-lean-queries` — appends `.lean()`
  - `no-unbounded-find` — appends `.limit(100)`
  - `no-debug-mode-production` — rewrites the flag to `process.env.NODE_ENV !== 'production'`
  - `require-tls-connection` — adds (or flips) `tls: true` in the connection options

  Every other dead declaration was removed rather than faked. A workspace lock
  (`scripts/__tests__/suggestions-meta-lock.test.ts`) now fails CI on either
  direction of the drift.

- [#416](https://github.com/ofri-peretz/eslint/pull/416) [`fc69481`](https://github.com/ofri-peretz/eslint/commit/fc69481d690fc2b7f36f41acd025c0bda4f25fe7) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-unencrypted-transmission` no longer flags protocol strings that are being
  inspected, or XML namespace identifiers.

  The rule reported **every** string literal containing `http://`, regardless of
  what the code did with it. Two false-positive classes followed, both measured by
  running the published ruleset over the Interlace monorepo:

  **The security check reported as the vulnerability.** The rule's own finding
  landed on this line:

  ```js
  // Skip external links, anchors, and absolute paths
  if (url.startsWith('http://') || url.startsWith('https://') || …)
  ```

  A protocol string passed to `startsWith` / `includes` / `match`, passed as the
  **first** argument to `replace` / `replaceAll`, or compared with `===`, is the
  thing being _looked for_ — not an endpoint being called. The second argument to
  `replace` / `replaceAll` is content being written, so
  `url.replace(p, 'http://evil.test')` still reports.

  **XML namespaces.** `xmlns="http://www.w3.org/2000/svg"` is the most common
  `http://` string in any React codebase — every inline SVG carries one. It is
  never fetched; namespaces are opaque identifiers and rewriting one to `https`
  breaks the document. Also covers the XSD/XSL/RDF and Inkscape/Adobe namespaces.

  Both are locked as `valid` cases, verified by reverting each guard and watching
  the rule report again. True positives are unaffected: `fetch('http://api…')`,
  `new WebSocket('ws://…')` and connection strings still report.

- Updated dependencies [[`b59e984`](https://github.com/ofri-peretz/eslint/commit/b59e984f8f98dcb59e6bd5d4ef23a75376821d17), [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25), [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211)]:
  - @interlace/eslint-devkit@1.11.0

## 1.2.14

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

## 1.2.13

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

- Updated dependencies [[`85e57a7`](https://github.com/ofri-peretz/eslint/commit/85e57a7c2facace33cae73749f6385fb8c7da41b), [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98), [`e5d31ab`](https://github.com/ofri-peretz/eslint/commit/e5d31abb924de8473ba64093d6d514f3c44049ae), [`1fb1cad`](https://github.com/ofri-peretz/eslint/commit/1fb1caddf8e5c20d43de9cede5d66565b297bee6), [`d1a3d8c`](https://github.com/ofri-peretz/eslint/commit/d1a3d8c62778ed027a8c522a3cf9b12a3b1c90b9)]:
  - @interlace/eslint-devkit@1.8.0

## 1.2.12

### Patch Changes

- [#364](https://github.com/ofri-peretz/eslint/pull/364) [`86baa02`](https://github.com/ofri-peretz/eslint/commit/86baa026485bf93d63f1523d6eb382e0a40cbb3f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add the ecosystem and oxlint marks to the README logo row. Each plugin now
  leads with Interlace -> its ecosystem (node, nestjs, express, react, mongodb,
  postgresql, mysql, sqlite, prisma, drizzle, knex, typeorm, sequelize, lambda,
  vercel, jwt) -> oxlint -> ESLint; the generic quality plugins carry the row
  without an ecosystem mark. README-only change - no rule behaviour is affected.
  The patch bump is what carries the new README onto npm, which only refreshes a
  package README on publish.

## 1.2.11

### Patch Changes

- [#359](https://github.com/ofri-peretz/eslint/pull/359) [`b2e887b`](https://github.com/ofri-peretz/eslint/commit/b2e887bb5dec8eff3d2907e4422e382abaac99d5) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Document the options the rules actually accept

  Ten option names appeared in rule docs but not in the rules' schemas. Because
  every schema sets `additionalProperties: false`, copying one out of the docs
  did not fail quietly — it aborted the whole lint run:

  ```
  Key "rules": Key "vercel-ai-security/no-hardcoded-api-keys":
    Value {"keyPatterns":[...]} should NOT have additional properties.
    Unexpected property "keyPatterns". Expected properties: "apiKeyPatterns".
  ```

  Six of the seven affected tables were fictional end to end — not one
  documented option existed. Affected rules: `no-hardcoded-api-keys`,
  `no-unsafe-output-handling`, `require-abort-signal`, `require-max-steps`,
  `require-max-tokens`, `require-tool-schema` and
  `browser-security/no-sensitive-localstorage`.

  Three "Mitigation: configure X" notes pointed at knobs that are hardcoded and
  were never configurable; they now say so instead of promising a fix that
  cannot be applied.

  No rule behaviour changes — this is documentation catching up to the schemas.

- Updated dependencies [[`e8e9ee6`](https://github.com/ofri-peretz/eslint/commit/e8e9ee6d521bac301d0554e54ec22afbe8f49e98)]:
  - @interlace/eslint-devkit@1.7.0

## 1.2.10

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

## 1.2.9

### Patch Changes

- [#294](https://github.com/ofri-peretz/eslint/pull/294) [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Rewrite `description` and `keywords` on every published package for npm search discovery. npm ranks on name, description, and keywords, and the registry only picks up these fields at publish — so this is metadata-only and takes effect for each package on its next release.

  **Descriptions now lead with the search phrase.** Every one starts `ESLint plugin for <the thing you'd search>` instead of a brand-first or category-first framing, and names the concrete vulnerabilities the plugin actually detects. Three were corrected while doing so:

  - `eslint-plugin-import-next` claimed "100x faster no-cycle detection". No 100x measurement exists: `CLAIMS.md` records **3.1x end-to-end** (8x in pure rule execution) on a 5,483-file React codebase, and the highest number in any benchmark result is 54.9x on the synthetic corpus. The description now states the real-codebase figure.
  - `eslint-plugin-secure-coding` claimed SQL injection, XSS and CSRF coverage — none of which are its rules. It now names what it does detect: LDAP, XPath, XXE, GraphQL and template injection, unsafe deserialization, ReDoS, missing authentication, and PII in logs.
  - `eslint-plugin-secure-coding` ("89 rules") and `eslint-plugin-react-a11y` ("37 rules") hard-coded rule counts that had drifted from reality. Counts are generated into `interlace-numbers.json`; hand-typed copies are removed rather than corrected.

  **Keywords now match the vocabulary of the plugins that rank.** `eslint-plugin-security`, `eslint-plugin-jsx-a11y`, `eslint-plugin-n` and `eslint-plugin-import` all carry the `eslint` / `eslintplugin` / `eslint-plugin` trio — six of our packages were missing `eslintplugin`, and every one now carries all three plus `static-analysis`, `linting` and `code-quality`. Security plugins add `sast`, `appsec` and `vulnerability`; `node-security` and `secure-coding` also carry `nodesecurity`, the exact keyword `eslint-plugin-security` ranks on. Each plugin gained the CWE identifiers and attack names for what it detects (`cwe-78` command injection, `cwe-22` path traversal, `cwe-89` SQL injection, `cwe-79` XSS, `cwe-347` JWT algorithm confusion, `cwe-352` CSRF, `cwe-943` NoSQL injection), and `node-security` gained the crypto vocabulary it had been missing entirely despite absorbing the crypto rule set (`crypto`, `cryptography`, `weak-hash`, `md5`, `sha1`, `timing-attack`).

  No rule behavior, exports, or configuration changes.

- Updated dependencies [[`e1cdf83`](https://github.com/ofri-peretz/eslint/commit/e1cdf83e3db761907f0ab06f7fc6c1f1da7513a5), [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358)]:
  - @interlace/eslint-devkit@1.4.3

## 1.2.8

### Patch Changes

- [#269](https://github.com/ofri-peretz/eslint/pull/269) [`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - docs: dual-logo README header (Interlace mark + ESLint mark side by side) and closing Interlace footer — refreshes the README rendered on npmjs.com. No runtime changes.

- Updated dependencies [[`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad)]:
  - @interlace/eslint-devkit@1.4.2

## 1.2.7

### Patch Changes

- [#252](https://github.com/ofri-peretz/eslint/pull/252) [`d67e395`](https://github.com/ofri-peretz/eslint/commit/d67e3953c2748ad36e6aebe0f24b1d04e518b4d0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix Codecov badge showing "unknown" — switch from flag to component URL format

## 1.2.6

### Patch Changes

- [#225](https://github.com/ofri-peretz/eslint/pull/225) [`34ff5a8`](https://github.com/ofri-peretz/eslint/commit/34ff5a8e6f5126c5d1c0a524759e0af2b5476b46) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - CI-only: pin all coverage thresholds at 100% (integration target, merges last).

## 1.2.5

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

## 1.2.4

### Patch Changes

- [#141](https://github.com/ofri-peretz/eslint/pull/141) [`38ab670`](https://github.com/ofri-peretz/eslint/commit/38ab670a0221684f4fd3d5dc3c05ddec7458ca2b) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix: remove false `meta.fixable: 'code'` declarations from 21 rules that had no `fix()` function

  Rules that declared `fixable: 'code'` in their ESLint meta without an actual `fix()` implementation would show the ⚡ auto-fix icon in editors and CI formatters but apply no change when `--fix` was run. This patch removes the misleading declaration from:
  - `browser-security/no-clickjacking`
  - `import-next/first`, `named`, `no-barrel-import`, `no-import-module-exports`, `no-namespace`
  - `node-security/no-buffer-overread`, `no-unsafe-dynamic-require`, `no-zip-slip`
  - `react-features/react-no-inline-functions`
  - `reliability/no-jsdoc-terminator-in-example` (uses `suggest`, not auto-fix; corrected to `hasSuggestions: true` only)
  - `secure-coding/no-directive-injection`, `no-electron-security-issues`, `no-graphql-injection`, `no-improper-sanitization`, `no-improper-type-validation`, `no-ldap-injection`, `no-unchecked-loop-condition`, `no-unlimited-resource-allocation`, `no-weak-password-recovery`, `no-xpath-injection`

- Updated dependencies [[`736a5fe`](https://github.com/ofri-peretz/eslint/commit/736a5fed47e673f6157ea900b29fe2a54e4bc7df)]:
  - @interlace/eslint-devkit@1.4.1

### Bug Fixes

- align codecov component IDs with full package names ([2831b968](https://github.com/ofri-peretz/eslint/commit/2831b968))
- resolve all benchmark FN/FP across security rules ([45ffb791](https://github.com/ofri-peretz/eslint/commit/45ffb791))

### Documentation

- fix changelog header format across all packages ([c3a15082](https://github.com/ofri-peretz/eslint/commit/c3a15082))

### ❤️ Thank You

- Ofri Peretz

## 1.2.3 — 2026-02-08

## 1.2.2 — 2026-02-06

### Bug Fixes

- align codecov component names and update docs components ([0a59a86c](https://github.com/ofri-peretz/eslint/commit/0a59a86c))

### ❤️ Thank You

- Ofri Peretz

## 1.2.1 — 2026-02-02

This was a version bump only for eslint-plugin-browser-security to align it with other projects, there were no code changes.

### Documentation

- 📘 Launched new documentation site: [eslint.interlace.tools](https://eslint.interlace.tools/)

## 1.0.0 — 2025-12-29

### Added

#### XSS Prevention Rules (2)

- `no-innerhtml` - Detect dangerous innerHTML/outerHTML assignments (CWE-79)
- `no-eval` - Detect eval(), new Function(), and string-based callbacks (CWE-95)

#### postMessage Security Rules (3)

- `require-postmessage-origin-check` - Require origin validation in message handlers (CWE-346)
- `no-postmessage-wildcard-origin` - Prevent wildcard targetOrigin in postMessage (CWE-346)
- `no-postmessage-innerhtml` - Prevent XSS via innerHTML in postMessage handlers (CWE-79)

#### Storage Security Rules (4)

- `no-sensitive-localstorage` - Prevent storing sensitive data in localStorage (CWE-922)
- `no-sensitive-sessionstorage` - Prevent storing sensitive data in sessionStorage (CWE-922)
- `no-sensitive-indexeddb` - Prevent storing sensitive data in IndexedDB (CWE-922)
- `no-jwt-in-storage` - Prevent storing JWT tokens in browser storage (CWE-922)

#### Cookie Security Rules (3)

- `no-sensitive-cookie-js` - Prevent storing sensitive data in cookies via JavaScript (CWE-1004)
- `no-cookie-auth-tokens` - Prevent auth tokens in JS-accessible cookies (CWE-1004)
- `require-cookie-secure-attrs` - Require Secure and SameSite cookie attributes (CWE-614)

#### WebSocket Security Rules (3)

- `require-websocket-wss` - Require secure WebSocket connections (wss://) (CWE-319)
- `no-websocket-innerhtml` - Prevent XSS via innerHTML in WebSocket handlers (CWE-79)
- `no-websocket-eval` - Prevent RCE via eval() in WebSocket handlers (CWE-95)

#### File API & Workers Security Rules (4)

- `no-filereader-innerhtml` - Prevent XSS via innerHTML with FileReader data (CWE-79)
- `require-blob-url-revocation` - Require revoking Blob URLs to prevent memory leaks (CWE-401)
- `no-dynamic-service-worker-url` - Prevent dynamic URLs in service worker registration (CWE-829)
- `no-worker-message-innerhtml` - Prevent XSS via innerHTML in Worker message handlers (CWE-79)

#### CSP Security Rules (2)

- `no-unsafe-inline-csp` - Disallow 'unsafe-inline' in CSP (CWE-79)
- `no-unsafe-eval-csp` - Disallow 'unsafe-eval' in CSP (CWE-95)

#### Presets (7)

- `recommended` - Balanced security defaults
- `strict` - All 21 rules as errors
- `xss` - XSS-focused rules only
- `storage` - Storage security rules only
- `postmessage` - postMessage security rules only
- `websocket` - WebSocket security rules only
- `cookies` - Cookie security rules only

#### Features

- LLM-optimized error messages with CWE references
- OWASP Top 10 2021 alignment
- TypeScript support with exported option types
- Comprehensive test coverage (297 tests, 97.73% line coverage)
- Auto-fix suggestions where safe

### Security

- Covers 8 CWEs: 79, 95, 319, 346, 401, 614, 829, 922, 1004
- Maps to OWASP Top 10 2021: A01, A02, A03
