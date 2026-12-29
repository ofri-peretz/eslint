# eslint-plugin-node-security

All notable changes to `eslint-plugin-node-security` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 6.7.0

### Minor Changes

- **✨ Feature** — `detect-non-literal-fs-filename` reports `res.sendFile` and `res.download` with a request path

  `res.sendFile(path.join(__dirname, 'files', req.query.f))` and `res.download('files/' + req.query.f)` let a
  visitor read files outside the folder, and are now reported like the same path given to `fs.readFile`.
  It stays silent with the `root` option, `path.basename()`, a constant path, and for `sendFile` on anything
  that is not the handler's response parameter.

## 6.6.5

### Patch Changes

- **🐛 Fix** — `no-self-signed-certs` now explains `NODE_TLS_REJECT_UNAUTHORIZED = '0'` in its own words: it turns certificate validation off for the whole process, and `NODE_EXTRA_CA_CERTS` is the way to trust a private certificate authority. What is reported does not change.

## 6.6.4

### Patch Changes

- **🐛 Fix** — `no-weak-hash-algorithm` no longer recommends SHA-256 for a password.

  A password hashed with MD5 or SHA-1 now gets its own message: use `crypto.scrypt` or argon2 with a random salt, and compare with `crypto.timingSafeEqual`. It offers no SHA-2 suggestion. What the rule reports is unchanged, and other hashes keep their message and suggestions.

## 6.6.3

### Patch Changes

- **🐛 Fix** — `no-ssrf` accepts a host check on a parsed URL when the request uses that URL's `href`.

## 6.6.2

### Patch Changes

- **🐛 Fix** — `no-ssrf` now accepts a guard only when it checks the value being requested, before the call, in the same function. It no longer reports a literal scheme and host followed only by `encodeURIComponent`-wrapped request values.

## 6.6.1

### Patch Changes

- **🐛 Fix** — Fix false positives. `no-identical-operands` no longer reports the NaN test `+a !== +a`. `no-mismatched-loop-counter` no longer reports `j = i++` and `i = ++j` updates. `no-shared-fill-reference` no longer reports `fill` on a `Buffer`, a typed array built in place or an object literal, or an array passed to an imported `fill` such as prettier's `builders.fill(parts)`. `require-stream-error-handler` no longer reports a `new PassThrough()` that is ended once and only piped.

## 6.6.0

### Minor Changes

- **✨ Feature** — `no-math-random-crypto` also reports a `Math.random()` draw passed as the key, IV or salt of a `node:crypto` call (`createHmac`, `createCipheriv`, `pbkdf2`, `scrypt`, `hkdf`, …), whatever the value is named.

## 6.5.1

### Patch Changes

- **🐛 Fix** — `no-identical-operands` skips the `v - v !== 0` NaN/Infinity idiom, and `no-toctou-vulnerability` no longer reports a `stat` result tested only for truthiness before a read (an existence check, as in liquidjs `bin/liquid.js`). A called `isFile()` or a read of a Stats field such as `size` still reports.

## 6.5.0

### Minor Changes

- **✨ Feature** — Five rules for Node core APIs, from the sonarjs gap: `no-permissive-file-mode` (group or other write bits on `fs` modes, CWE-732), `no-path-resolved-command` (`child_process` commands resolved through PATH, CWE-426), `no-short-key-size` (`generateKeyPair` below 2048 bits, CWE-326), `no-hardcoded-tmp-path` (fixed paths under `/tmp`, `/var/tmp` or `/dev/shm`, CWE-377) and `no-legacy-tls-version` (SSLv3, TLS 1.0 or 1.1 in `tls`, `https` and `http2` options, CWE-327). None is in `recommended`; all are in `strict`.

## 6.4.2

### Patch Changes

- **🐛 Fix** — `no-named-export`, `no-relative-packages`, `no-unanchored-ws-origin-check` and `require-ws-message-authorization` now declare oxlint as a supported runtime: each passes all of its own tests on oxlint's JS-plugin API.

## 6.4.1

### Patch Changes

- **🐛 Fix** — Stop false positives reported from real repositories: `no-toctou-vulnerability` on exclusive creates (`wx`), and `detect-eval-with-expression` in test files (new `allowInTests` option, default on) and on `new Function` used as a syntax probe.

## 6.4.0

### Minor Changes

- **✨ Feature** — Add `require-ws-message-authorization` (CWE-639) and `no-unanchored-ws-origin-check` (CWE-1385), both in `strict`. The first reports a `ws` message handler that serves a record chosen by the message without checking it against the connection's user. The second reports a WebSocket Origin allowlist regex missing its `^` or `$` anchor.

## 6.3.13

### Patch Changes

- **🐛 Fix** — Simplify the error-forward and returned-pipe checks in `require-stream-error-handler` and add tests that pin them; no behaviour change.

## 6.3.12

### Patch Changes

- **🐛 Fix** — Simplify the error-forward and returned-pipe checks in `require-stream-error-handler` and add tests that pin them; no behaviour change.

## 6.3.11

### Patch Changes

- **🐛 Fix** — `require-stream-error-handler` no longer reports a `.pipe()` destination whose pipe result is bound (`const s = a.pipe(b)`) and then listened to, returned, handed to a call, or given the source's error with `src.on('error', e => s.destroy(e))`. A handler on one end still does not cover the other: an uncovered source is reported.
- **🐛 Fix** — no-zip-slip no longer reports code that creates an archive

## 6.3.10

### Patch Changes

- **🐛 Fix** — `no-timing-unsafe-compare` no longer reports a comparison no caller is timing

  A string transform of a request value (`authorization.replace(/^Bearer /, '')`) against another request value is the caller's own value against itself. A value read back from a `Map` or `WeakMap` the file creates, and a pure function of server-held values (`sha256(fetchedBytes)`), are server-held. A request value against a configured secret still reports. The suggested fix now says to compare `Buffer.from(s, 'utf16le')` values after a length check, because `utf8` merges lone surrogates.

  Remaining gap: a session id against a header value, a stored content hash against a request-supplied version and an enum member imported from a package are still reported, because nothing in the file separates them from a credential.

## 6.3.9

### Patch Changes

- **🐛 Fix** — Fix a `RangeError: Maximum call stack size exceeded` on very large files. `node-security/no-timing-unsafe-compare` walked the AST with `stack.push(...value)`, and `Program.tokens` holds one entry per token, so a file of tens of thousands of lines passed more arguments than the engine allows and aborted the whole ESLint run. Every other `push(...array)` and `Math.max(...array)` on an array that grows with the source (`import-next/exports-last`, `lambda-security/no-error-swallowing`, and the walkers in `node-security`, `secure-coding`, `grpc-security`, `express-security`, `jwt-security`, `nestjs-security`, `react-features` and the devkit) now loops instead. `secure-coding/no-sensitive-data-exposure` also stops reporting a name ending in `ref` (`${tokenRef}` names the environment variable that holds a token, it is not the token).
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.3`

## 6.3.8

### Patch Changes

- **🐛 Fix** — no-zip-slip no longer reports node-tar extract or a path used as text

  `no-zip-slip` no longer reports `tar.extract` from node-tar called with an options literal that leaves `preservePaths` off, or a joined path that only becomes error or console text. `preservePaths: true`, options held in a variable, and a path that also opens a file keep reporting (Budibase, oracle).

## 6.3.7

### Patch Changes

- **🐛 Fix** — Test-only: fixtures that kill the mutants the platform-DOMParser, selection-and-timing and conditional-rethrow changes left alive.

## 6.3.6

### Patch Changes

- **🐛 Fix** — `no-timing-unsafe-compare` no longer reports a comparison against an enum member, a `as const` property or a literal-union value

  The rule matched the enum MEMBER's spelling: `event !== InteractionEvent.ForgotPassword` (Logto, 27 of 29 reports) and `event.type === WebhookEvents.SecretModified` (Infisical, 18) were reported because `Password` and `Secret` are secret words. An enum member is a value its declaration writes out, so it is a constant like a string literal. The rule now reads the enum where it is declared, in the same file or in a module imported by a relative path, and stays silent when the member's value is written out. A member computed by a call, an enum from a package or a path alias, and a class static or plain object that only looks like an enum still report.

  Also silent: a property of an object the file declares `as const`, a name annotated with a literal union or an enum (`expected: 'access' | 'refresh'`), and an `If-None-Match` compared with an entity tag cut to a prefix of a content digest (`.digest('hex').slice(0, 32)`, Langfuse). A cut of a keyed digest (`createHmac`) still reports.

  `@interlace/eslint-devkit` exports `valueFollow.enumMember`, which `sql-safety` already used privately.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.2`

## 6.3.5

### Patch Changes

- **🐛 Fix** — Four false positives measured on real repositories, each fixed by following where the value goes. `secure-coding/no-xxe-injection` no longer reports the platform `DOMParser` (an undeclared global, which the HTML standard forbids from fetching an external entity) or linkedom, probed against an external-entity canary with no leak; an imported or locally declared `DOMParser` and every entity-capable package keep reporting (23 findings on next-ai-draw-io). `node-security/no-math-random-crypto` no longer reports a draw that only picks an element that already exists, sets a timer delay or is compared, however its binding is named; a pick from an alphabet, an accumulator (`token += CHARS[draw]`) and a draw that is also stored keep reporting (terraform-aws-github-runner, next-ai-draw-io). `secure-coding/no-improper-sanitization` no longer reports a `& < >` text escaper in a file that also ships the quote-escaping half and never calls the text escaper inside a tag, a constant inside `res.json({...})`, or a constant inside `new Command({...})`; dangerous markup, a text escaper used in an attribute, and a string built from request data keep reporting (apostrophe, n8n-mcp, next-ai-draw-io). `lambda-security/no-error-swallowing` no longer reports a catch that rethrows everything a negated test on the error leaves out (`if (!isNotFound(error)) throw error`); the opposite polarity and a test that never reads the error keep reporting (terraform-aws-github-runner).

## 6.3.4

### Patch Changes

- **🐛 Fix** — `no-dynamic-algorithm-selection` no longer reports an algorithm name read from a string enum declared in the same file. `createCipheriv(SecretEncryptionAlgo.AES_256_GCM, key, iv)`, and a `const` that holds such a member, can only produce a name the author wrote down, which is the allowlist the rule asks for. A member read by a caller-supplied key (`Algo[name]`), an enum with a numeric or computed member, a merged enum and an imported enum keep being reported. Seen on Infisical.
- **🐛 Fix** — `no-toctou-vulnerability` no longer reports a check-then-use on a path beneath a directory the code created with `fs.mkdtemp` / `mkdtempSync` (also awaited, and through `path.join` or a template). `mkdtemp` makes a 0700 directory owned by the caller, so no other unprivileged user can create or swap a name inside it: the same absence of a shared namespace the per-user-root exemption already relies on. A path in the shared temp root, a `mkdtemp` that is not `fs`'s, and a path joined from unvalidated input (the Vendure `path.join(importAssetsDir, assetPath)` shape) are still reported. Seen on docmost.

## 6.3.3

### Patch Changes

- **🐛 Fix** — `no-timing-unsafe-compare` no longer reports an etag check, a record id, or the caller's own `@Body()` value

  Three false-positive shapes turned up when scanning Wiki.js, Trigger.dev and Docmost:

  - An `If-None-Match` / `If-Match` header compared with the etag the handler sends back. The etag is public, even when it is a SHA-1 of the content. The exemption covers only a keyless `createHash(…).update(…).digest(…)` chain, or a value neither named as a secret nor derived with crypto, followed through single-write bindings, and only a request header receiver; the same header against a stored secret, an HMAC under any name or a digest with another value concatenated in still reports. This covers `req.headers[…]`, `headers.get(…)`, `req.get(…)` and a `const` bound to any of them.
  - A name ending in `Id`/`Ids`, such as `localAuthId` or `tokenId`, is now a record key. These were added to the default `nonSecretTails`. A configured secret pattern that itself ends in the tail is still a secret, so `sessionId` keeps reporting.
  - A NestJS `@Body()` / `@Query()` / `@Param()` parameter now reads as the request. Docmost's `dto.sessionId === req.raw.sessionId` has the caller on both sides, so it is not reported. A `@Body()` token compared with a stored reset token now reports; before, it read as two server values.

  devkit: `requestSource` (structural request-payload recognition, including `hasPayloadDecorator`) is now exported, namespaced like `valueFollow`.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.0`

## 6.3.2

### Patch Changes

- **🐛 Fix** — `no-arbitrary-file-access` now decides that a path variable is a function parameter by scope resolution, not by matching its name while walking up the tree. A `catch (file)` binding that shadows an outer `file` parameter fed request input is no longer reported as that parameter.
- **🐛 Fix** — `isSeparatorAnchored` now lives in `@interlace/eslint-devkit`. node-security's file-access rules and mcp-sdk-security's `no-path-traversal-in-tool` each carried their own copy, and the two had to be changed together. Both now import the one shared helper, so a `startsWith` containment guard gets the same verdict from every rule. Rule behaviour does not change.
- **🐛 Fix** — `no-timing-unsafe-compare`: a comparison against `void 0` is a comparison against `undefined`, the spelling bundlers and minifiers emit. `meta?.progressToken === void 0` in a bundled MCP server is a presence check, not a secret comparison. `=== undefined` was already silent. A token compared with a configured secret still reports.
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.4.0`

## 6.3.1

### Patch Changes

- **🐛 Fix** — no-timing-unsafe-compare skips browser code

  A timing oracle needs the comparison to run on a server the attacker can time. In a React, Vue, Svelte or Angular module it runs in the user's own browser: OpenWA's dashboard compares a socket event's `sessionId` with the session the user picked, and the rule reported it as a secret compare. Files that start with `'use client'`, are `.tsx`/`.jsx`/`.vue`/`.svelte`, or import a UI framework (not type-only) are now skipped; `'use server'` overrides all of them. `includeBrowserCode: true` restores the old behaviour. On the files that drew the rule's 82 reports in a 40-app scan, 30 were browser code and are now silent.

- **🐛 Fix** — no-timing-unsafe-compare skips imported literal constants and plain digests of request data

  An imported name is followed across relative imports, and a value written there as a literal counts as a constant, the way a local `const` already did. Unleash compares an event type with `API_TOKEN_DELETED = 'api-token-deleted'`, which was reported because of the word `token`. A property of an imported object of literals counts too: Ghost compares `ctx.path` with `ROUTES.resetPassword`. A `createHash(...).update(...).digest()` is a secret only when something it hashes was not supplied by the caller. Before, comparing the SHA-256 of the request body with the client's `content-sha256` header was reported, as in Unleash's edge HMAC verifier. The digest is recognised through the `crypto` namespace too (`crypto.createHash(...)`). Keyed derivations and digests of stored values still report, and so does an HMAC written inline in the template it is compared as (`` `sha256=${createHmac(...)...}` === header ``), which was missed before. An input joined with a server value by any operator (`req.body + pepper`, `req.body ^ pepper`, a template carrying both) is not the caller's; an encoding argument (`.update(body, 'utf8')`) is not an input; a chain call other than `digest`, `toString`, `toLowerCase` or `toUpperCase` (`.concat(secret)`) is not a plain digest; and an imported object written to again in its module (`KEYS.api = process.env.KEY`, `Object.assign`, `delete`) is not a constant.

- **🐛 Fix** — no-timing-unsafe-compare keeps checking server code that shares a file with JSX

  The browser-code skip now leaves a file checked when it also holds server code: an exported Remix `loader` or `action`, a Next.js data or metadata function, a Next.js app-router file (a server component unless it says `'use client'`), or an inline `'use server'` action. A react import whose names are all `type` (`import { type FC } from 'react'`) no longer counts as browser code. And a plain digest of the request is the caller's only when every part of its input is: a binding that joins a server value (`const payload = req.body + pepper`) or an unknown call around the body now keeps the report. Session state read through the request (`req.session.apiToken`) is the server's, a local `String`, `JSON` or `Buffer` is not the built-in, and a literal and the body in separate `.update()` calls are judged together.

- **🐛 Fix** — no-timing-unsafe-compare checks a .tsx or .jsx file that renders no JSX

  The browser-code skip treated every `.tsx` and `.jsx` file as a UI component, so a request handler in a `.tsx` file (a Remix loader, or the case registry's `case.tsx`) compared `req.headers.authorization === apiKey` with no report. Seven registry cases regressed (ILB-0008, 0043, 0099 to 0102, 0104). The extension now counts only when the file renders JSX; a component built with the automatic JSX runtime still needs no import to be skipped. On the 40-app scan, the 30 browser-code reports stay skipped.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.3.1`

## 6.3.0

### Minor Changes

- **✨ Feature** — Add `no-modulo-biased-random` (strict): reports a byte from `crypto.randomBytes` or `getRandomValues` reduced with `%` to pick a character when the divisor does not divide the byte's range, which makes some characters of a generated secret more likely than others.

### Patch Changes

- **🐛 Fix** — Fix false positives found linting popular Node.js packages and Express/NestJS starters.

  - `no-zip-slip`: `zlib.createGzip()` / `createGunzip()` no longer make a file an archive file (a gzip stream has no entry names), so `path.join(this.dirname, this.filename)` in a log transport is not an archive entry. A bare `unzip(...)` call whose callee is bound to a relative module is the project's own code and is not an extraction. A member canonicalized in place by path-module calls, as a statement (`opts.path = path.resolve(path.normalize(opts.path))`), is not a join onto anything; any later read of it is judged on its own. The same join in a file that imports an archive library, a bare `unzip` imported from a package, a relative binding that is reassigned, two entries in one join, and an entry used as a join base still report.
  - `require-stream-error-handler`: an `'error'` listener at the end of a pipe chain (`src.pipe(dest).on('finish', f).on('error', h)`) covers `dest`, because `.pipe()` returns its destination. A destination built in place is covered by the listener that ends the chain. A stream binding returned by the function that owns it, assigned once (resolved by scope, not by name), is handed to the caller, who owns its listeners. A stream piped into and never returned, passed on or listened to still reports.

- **🐛 Fix** — `no-toctou-vulnerability`: `if (existsSync(p)) rmSync(p, { force: true })` is no longer reported. With a static `force: true` option, `rm`/`rmSync` (including `fs.promises.rm`) swallows ENOENT, so the check is redundant rather than racy. `rm` with `force: false`, without `force`, with spread options, and every other mutation (`unlinkSync`, `writeFileSync`, ...) still report.

## 6.2.1

### Patch Changes

- **🐛 Fix** — no-unbounded-decompression accepts a payload an AEAD decipher authenticated

  nestjs/workflows inflates a payload only after `Buffer.concat([decipher.update(…), decipher.final()])` on an `aes-256-gcm` decipher with `setAuthTag`. `final()` throws unless the tag verifies, so a bomb needs the key. The whole chain is required: a node:crypto `createDecipheriv` with a literal GCM/CCM/OCB/ChaCha20-Poly1305 algorithm, `setAuthTag`, `final()` on the same decipher, and every write of the payload binding.

- **🐛 Fix** — no-unsafe-buffer-alloc accepts a ternary cap on a wire size

  `n <= MAX ? Buffer.alloc(n) : null` caps the size exactly as `if (n <= MAX) return Buffer.alloc(n)` does, and only the `if` spelling was recognised. The arm a ternary's test caps no longer reports `unboundedAllocation`; the other arm still does.

- **🐛 Fix** — no-unsafe-buffer-alloc reads `.length` of a declared Buffer or string as a size in memory

  nestjs/mail allocates `message.length * 2 + 5` for dot-stuffing a `message: Buffer`. That is at most twice what is already held, not a length prefix the peer wrote, but the name `message` decided it. The declared type (`Buffer`, `Uint8Array`, `ArrayBuffer`, `string`) is the evidence: an untyped or `any` value may be parsed JSON whose `length` field is any number, and still reports.

- **🐛 Fix** — skip test and spec files by default

  `no-unbounded-decompression` now skips test and spec files by default, matching `no-math-random-crypto`, `no-toctou-vulnerability` and `require-stream-error-handler`: its `allowInTests` option defaults to `true`, and `allowInTests: false` restores linting them.

- **🐛 Fix** — no-shell-injection lets a number-typed part into a command

  `execSync('taskkill /pid ' + pid + ' /T /F')` with `pid: number` (nestjs/nest-cli tree-kill.ts) has no injectable part: a number interpolates as digits. A part declared `: number`, coerced with `Number()`/`parseInt()`/`parseFloat()`, a unary expression, or a binary expression other than `+` (all numbers or booleans) no longer reports. A `number | string` union, an unannotated parameter, or a local function named `Number` still does.

- **🐛 Fix** — `require-storage-encryption` no longer reads written CONTENT as a credential name

  `namesACredential` matched a credential word anywhere in a string or template literal's text, including the
  _content_ being written to disk rather than a key or path naming it. A test stub that writes a fake CLI's JSON
  output — `writeFileSync(bin, \`#!/bin/sh\nprintf '{"usage":{"input_tokens":10}}'\n\`)` — contains "token"
  incidentally, inside prose that is printed, not stored, and was reported as an unencrypted credential write
  (CWE-312).

  Fixed by requiring a NAME to be a single token: no identifier, key or path segment contains whitespace, so a
  multi-word or multi-line string is evidence of what is printed, never of what is stored.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.2.0`

## 6.2.0

### Minor Changes

- **✨ Feature** — `require-emitter-error-handler`, and `require-stream-error-handler` reads `Readable.fromWeb`

  New rule `require-emitter-error-handler` (CWE-248). A `ClientRequest` or `ChildProcess` that emits `'error'` with no listener throws from the event loop, and a `try/catch` around the call or the `await` cannot catch it. The rule reports the value returned by `http.request`, `http.get`, `https.request`, `https.get`, `child_process.spawn` and `child_process.fork`, resolved by import provenance (default, namespace and named imports, aliases, `node:` specifiers, `require`), when no `.on('error')`, `.once('error')` or `.addListener('error')` is registered on it. Being the destination of `.pipe()` is not a listener. Two production crashes found on 2026-11-24 have this shape: parse-server's GraphQL file upload and Eleventy's `spawn('git', ...)` helper.

  It stays silent when the emitter escapes (returned, stored, or passed to any function other than as a pipe destination, which includes `events.once`, `stream.pipeline` and `finished`; that is the rule's ceiling). `exec` and `execFile` are not in the table: Node attaches its own `'error'` listener inside both, so they cannot crash this way, with or without a callback. Promisified forms resolve to no module.

  It is a separate rule, not an extension of `require-stream-error-handler`: that rule is triggered by a `.pipe()` and reads stream constructors by name, this one by the creation of an emitter resolved to its module, with or without a pipe. It is in `strict` and not in `recommended`; the corpus measurement a promotion needs has not been made.

  `require-stream-error-handler`: `Readable.fromWeb(body).pipe(dest)` reported the destination and never the source, because `fromWeb` was not a stream constructor. `Readable.fromWeb`, `Writable.fromWeb` and `Duplex.fromWeb`, resolved to `node:stream`, now count, and the report lands on the stream that emits.

## 6.1.5

### Patch Changes

- **🐛 Fix** — no-dynamic-algorithm-selection no longer trusts a cast hidden under `satisfies` or inside a helper

  `(req.query.alg as 'sha256') satisfies 'sha256'` and a helper declared `: 'sha256' | 'sha512'` whose
  body returns `value as 'sha256'` both still report: the cast is erased at runtime. `as const` and a
  cast of a literal keep the exemption.

- **🐛 Fix** — `lock-file`: no longer reports a package published as a library (a `package.json` that is not `"private": true` and declares `main`, `exports` or `files`). npm never installs from a dependency's lock file, so libraries such as `express`, `body-parser` and `cors` ship without one on purpose. Apps, private packages and unparseable manifests still report.

  `require-secure-deletion`: no longer reports a `delete` (or `Reflect.deleteProperty`) on a local binding that holds a fresh shallow copy made with `{ ...source }` or `Object.assign({}, source)` and is never reassigned, the way code strips keys before passing options on. Deletes on the original object, a parameter, an alias or a reassigned binding still report.

- **🐛 Fix** — stop flagging three safe shapes found in NestJS's own code

  Each exemption is narrow, and a lookalike that is a real bug still reports.

  - `no-dynamic-algorithm-selection`: a value the compiler holds to a union of string literals
    (`satisfies`, a declared return type, or a same-file helper whose cast body is built only from
    literals and closed-typed parameters). A bare `req.query.algorithm as 'sha256'` still reports.
  - `no-timing-unsafe-compare`: an imported binding such as Nest's `REQUEST` DI token is not the
    request object. An imported function called with request data still reports.
  - `require-stream-error-handler`: `return src.pipe(dest)` hands `dest` to the caller, which attaches
    the error handler. A pipe returned from a callback still reports.

- **🐛 Fix** — `no-timing-unsafe-compare` no longer lets a `scheme` word mask an unrelated secret in the same identifier

  A `scheme`/`schemes` word in `nonSecretWords` used to exempt the WHOLE identifier from `secretPatterns` matching, so `schemeToken === req.body.value` was not reported even though `token` independently names a credential. The exemption now cancels only the `auth` pattern it pairs with (`auth_scheme_lower === auth_params.scheme`, the public prefix of an `Authorization` header), so a real secret compared next to a scheme word still reports (#1685).

## 6.1.4

### Patch Changes

- **🐛 Fix** — Found linting open-source Node apps.

  - `no-timing-unsafe-compare`: a value the server holds compared with another
    value the server holds (`req.session.csrfSecret` against its own memo, a row
    of `req.user.sessions` against the current session id) is no longer reported.
    New detection: a configured secret (`process.env.*SECRET*`/`*KEY*`/`*TOKEN*`,
    or a secret property of an imported `config`) compared with a parameter or a
    constructor-supplied field is reported without a request in sight. Two secret
    names alone stay silent, as before.
  - `detect-eval-with-expression`: `new Function('s', 'return import(s)')` is skipped.

## 6.1.3

### Patch Changes

- **🐛 Fix** — Fix false positives found linting popular Node.js packages.

  - `no-unsafe-buffer-alloc`: a buffer filled by `fs.read(fd, buf, 0, n, pos, (err, bytesRead) => buf.slice(0, bytesRead))` is recognised in the callback spelling, as the synchronous and promise spellings already were, provided the callback's third parameter (which aliases the whole buffer) is absent or never read; and `count === buf.byteLength ? buf : buf.subarray(0, count)` after a `readSync` hands out the whole buffer only on the arm where the read filled it. A callback that reads its third parameter, a callback that hands out the whole buffer, and the unmatched arm of the length test still report.
  - `no-deprecated-buffer`: `new Buffer(...)` in the branch of a feature check that only a runtime without `Buffer.alloc` / `Buffer.allocUnsafe` / `Buffer.from` takes is not reported. The same call in the branch that runs where the API exists, behind an unrelated test, or with no check still reports.
  - `no-buffer-overread`: the `noAssert` argument is recognised on `Buffer`'s numeric accessors only (`readUInt32LE`, `writeDoubleBE`, `readUIntBE`...). `writeFileTo(path, data, true)` is an `overwrite` flag, not `noAssert`.

- **🐛 Fix** — Fix four false positives found linting popular Express/NestJS packages.

  - `no-timing-unsafe-compare`: an auth-scheme word (`auth_scheme`, `scheme`) is a public header token, not a secret, and a value bound through a chained assignment (`var id = req.sessionID = read(req)`) is now read as coming from the request, so two client-held copies of one session id are no longer reported as a secret comparison. A real token or HMAC compared with `===` still reports.
  - `no-arbitrary-file-access`: a hand-written prefix-containment guard (`(p + sep).substr(0, root.length) !== root`, or its `slice` / `substring` spelling, against a root that provably ends at a separator) is recognised like `startsWith`, and a reject block may log before it returns. An unguarded `readFile(req.query.path)` still reports.
  - `detect-eval-with-expression`: a discarded `new vm.Script(source)` inside a `try` whose `catch` tests `instanceof SyntaxError` is a syntax probe, not code execution. A script that is kept, chained to `.runInContext`, or has no such handler still reports.

## 6.1.2

### Patch Changes

- **🐛 Fix** — two false positives found by linting Vite

  `detect-eval-with-expression` no longer reports `Function('return this')()`, the portable global-object probe (also `return globalThis`, with an optional strict-mode prologue). It has a fixed body and no parameters. Any other literal body, and anything assembled at runtime, still reports.

  `no-math-random-crypto` no longer reports a binding whose name is an everyday identifier word (`hash`, `key`, `code`) when every read of it lands in a file name, such as a timestamped temp-file suffix: a path argument of a `path.*` or `fs.*` call (not file content), or a template that ends up in one or in a file-named binding (a `.ext` suffix alone, as in an HMAC key, is not enough). A strong secret name (`token`, `salt`, `nonce`, ...), a binding also used for anything else, and a binding nothing reads still report.

## 6.1.1

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

## 6.1.0

### Minor Changes

- **🐛 Fix** — `no-math-random-crypto` reads a security value from the slot it lands in

  A draw is now reported when the call names the slot with a string literal (`headers.set('X-SRF-TOKEN', ...)`, `res.setHeader`, `res.cookie`, `localStorage.setItem`, `url.searchParams.set('nonce', ...)`, `{ 'X-CSRF-Token': ... }`) and when it is the OAuth `state` of an authorization request (after `state=` in a URL, a `state` query parameter, or an object with `client_id` / `redirect_uri` / `response_type` / `scope`). `state` alone still decides nothing. Also no longer reported: a `.sort(() => Math.random() - 0.5)` shuffle, and keys qualified as `dom`, `element`, `node`, `item`, `list`, `child`, `component`, `render`, `data` or `color`.

## 6.0.7

### Patch Changes

- **📚 Docs** — ship an AGENTS.md that tells AI assistants how to enable the plugin and what each preset catches

  Generated from the package's own presets and rules, so it cannot drift. `eslint-plugin-secure-coding`: the README no longer shows `...configs.recommended` spread into an array, which threw "not iterable".

## 6.0.6

### Patch Changes

- **🐛 Fix** — no-timing-unsafe-compare drops dead separator spellings of the token compounds

  `api_token`, `x-session-token` and similar already match the whole-word
  `token` default, because a separator is a word boundary. So the `_` and `-`
  spellings of `apiToken`, `sessionToken`, `idToken` and `csrfToken` (added in
  PR 1581, not yet published) matched nothing the rule did not already match.
  The camelCase compounds stay: they catch a lowercase `apitoken`. No behaviour
  change.

## 6.0.5

### Patch Changes

- **📚 Docs** — eight doc defects found by Codacy's reviewer, and every doc's CWE and severity now match the rule

  Codacy renders these docs from the release tag (codacy/codacy-eslint#5025).

  - `no-unsafe-buffer-alloc`: a one-argument `copy`/`set`/`write` from a source
    shorter than the buffer leaves the tail uninitialized. The rule accepts it as
    covering; that is now documented as a known false negative, and the safe
    examples size from the source or send only `buf.subarray(0, written)`.
  - `no-toctou-vulnerability`: the suggested fix was `access()` then
    `readFile()`, the race itself. It is now one `open` (with `O_NOFOLLOW` or
    `'wx'` as the case needs) and an `ENOENT` handler.
  - `no-ssrf`: the safe example allowlisted a hostname and never checked where it
    resolved. It now resolves, rejects private, loopback and link-local
    addresses, and pins the socket to the checked address.
  - `detect-non-literal-fs-filename`: `startsWith(baseDir)` accepted
    `/safe-dir-evil`. Containment is now `path.relative`-based, with a realpath
    check for symlinks.
  - `no-static-iv`: the AES-GCM example dropped the auth tag. It now stores
    `getAuthTag()` with the nonce and calls `setAuthTag()` on decrypt.
  - `detect-child-process`, `detect-non-literal-fs-filename`, `no-buffer-overread`,
    `no-zip-slip`: a template `CWE-693` header replaced by the rule's CWE.
    Front-matter `cwe` and `severity` now match each rule's meta and CVSS band
    across all node-security docs.
  - `lock-file`: "npm, yarn, or npm" now reads "npm, yarn, or pnpm", the schema's
    enum.

- **🐛 Fix** — three false positives found scanning the MCP TypeScript SDK examples and tolaria

  - `no-timing-unsafe-compare`: a secret pattern shorter than six letters (`token`,
    `auth`, `hash`, `jwt`, …) now matches only as a whole word of the identifier,
    so `grantedMaxTokens === params.maxTokens` (a count of LLM tokens) is no longer
    a timing oracle. `accessToken`, `x_auth_token` and `JWTValue` still match;
    `authorization` and lowercase-safe compounds (`apiToken`, `sessionToken`,
    `idToken`, `csrfToken`) are default patterns of their own. A pattern with regex
    syntax keeps substring semantics.
  - `no-unsafe-buffer-alloc`: `Buffer.allocUnsafe(n)` filled by `fs.readSync(fd, buf, 0, …)`
    or an awaited `handle.read(buf, 0, …)` on a handle from `fs/promises` `open()`,
    whose count is never rewritten, and then read only through
    `subarray(0, count)`, `slice(0, count)` or `toString(enc, 0, count)` is no
    longer reported — the uninitialized tail is never looked at. Any other read,
    bound or offset still reports.
  - `no-dynamic-command-string`: a parameter of a file-local, unexported function
    whose every call passes a string literal (`commandPath('axe')`) is treated as a
    constant, like a `const`. `no-shell-injection` does not follow parameters, and
    its docs now say why.

## 6.0.4

### Patch Changes

- **📚 Docs** — npm descriptions lead with what people search for

  Each description now opens with the search phrase, such as "ESLint NestJS security rules — …" instead of "ESLint plugin for NestJS security — …". npm search ranks that opening phrase above download counts, so the old wording kept these packages out of the results for searches like "eslint security". The oxlint-plugin-* aliases open the same way, with "Oxlint". No rule or code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.4`

## 6.0.3

### Patch Changes

- **🐛 Fix** — `detect-non-literal-fs-filename` reads `/* global */` directives the way ESLint does

  Names may be separated by whitespace as well as commas, a `-- justification` is ignored, `: off` removes a global, and a later directive overrides an earlier one.

## 6.0.2

### Patch Changes

- **🐛 Fix** — `detect-non-literal-fs-filename` honours `/* global NAME */` declarations under oxlint too. A path built from a declared global (configuration the environment provides) was silent under ESLint and reported under oxlint, whose scope manager does not read the comment.

## 6.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.1`

## 6.0.0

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

## 5.8.4

### Patch Changes

- **📚 Docs** — README rule counts match the shipped rules (browser-security 46, node-security 43, lambda-security 14). Republishes so the npm page stops showing the old numbers. No rule or config changes.
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.21.2`

## 5.8.3

### Patch Changes

- **🐛 Fix** — `no-insecure-rsa-padding` and `no-unsafe-buffer-alloc` read the value, not the spelling

  - `no-insecure-rsa-padding` reports PKCS#1 v1.5 padding held in a `const` or passed as a shorthand `{ padding }`.
  - `no-unsafe-buffer-alloc` treats only an upper bound that rejects the request as a guard. A lower bound (`size > 0`), a check that does not leave, a guard after the allocation, and a cap the peer chooses no longer silence it.
  - `no-dynamic-require` documents its `allowPatterns` option.

## 5.8.2

### Patch Changes

- **🐛 Fix** — sinks are found by resolving the import, not by name

  Checked against a Quint model of each rule's documented contract (`npm run fidelity`) and by Stryker mutation testing. Rules now resolve `crypto`, `fs`, `child_process` and friends through their import. So a renamed or destructured import (`import { createCipheriv as x }`, `const { exec: run } = require('node:child_process')`) is reported, and a local object that merely shares the name (`const fs = {...}`) is not. Lines that a rule's doc lists as "Not a finding" are no longer reported. `lock-file` reports a missing lock file on every lint run in a long-lived process, not once per process.

## 5.8.1

### Patch Changes

- **🐛 Fix** — `no-weak-hash-algorithm` reports `createHash('sha-1')`

  Node accepts `'sha-1'` and `'SHA-1'` for the same digest as `'sha1'`, but the pattern only
  matched the unhyphenated spelling, so a password hashed with `createHash('sha-1')` was not
  reported. Found by the Quint fidelity check (`npm run fidelity`).

  Also from the devkit resolver fix: `detect-non-literal-fs-filename` now sees
  `const { promises: { readFile } } = require('fs')` and an object rest of `fs`, and
  `no-unbounded-decompression` sees an object rest of `zlib`.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.21.1`

## 5.8.0

### Minor Changes

- **✨ Feature** — `reportLiteralComparands` option for `no-timing-unsafe-compare`; a bare `eval()` no longer reports

  `no-timing-unsafe-compare` has a new option, `reportLiteralComparands` (boolean,
  default `false`). With it on, a secret-named value compared against a string
  literal reports in either order, on the name alone: `password === 'mypass'` and
  `'mypass' === password`. This matches `eslint-plugin-security`'s
  `detect-possible-timing-attacks`. It is off by default because a string comparand
  is usually a tag rather than a secret (`revokedToken === 'access'`), so existing
  configs report exactly what they did before.

  `detect-eval-with-expression` no longer reports `eval()` called with no argument.
  There is no string, so nothing can run. `eval(userInput)` still reports.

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

## 5.7.0

### Minor Changes

- **✨ Feature** — `detect-non-literal-fs-filename`: new opt-in option `reportWholeProcessValues` (default `false`). Set to `true`, the rule reports a `process.argv` / `process.env` value used as the whole path, e.g. `fs.readFileSync(process.argv[2])`. That matches `eslint-plugin-security`'s rule of the same name, so a drop-in for it loses no finding. The default is unchanged: whoever sets argv or the environment already chooses which files the process opens.

## 5.6.12

### Patch Changes

- **🐛 Fix** — `resolveModuleBinding` resolves a static computed destructuring key: `const { ['promises']: fsp } = require('node:fs')` names `fs.promises` like `{ promises: fsp }` does. A runtime key (`{ [k]: v }`) still abstains. node-security's `no-arbitrary-file-access`, `no-static-iv` and `no-unbounded-decompression` now report that spelling; cli-floor drops its local copy of the same resolution.
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.20.1`

## 5.6.11

### Patch Changes

- **🐛 Fix** — close the FP/FN policy gaps left open by the 2026-10-18 audit

  - `lock-file` stops its upward search at the repository root (the nearest ancestor holding `.git`, a directory or a worktree/submodule file). A stray `~/pnpm-lock.yaml` no longer satisfies every project under the home directory. With no `.git` above the file, the search still runs to the filesystem root.
  - `no-shell-injection` reports `exec(cmd + args)` — a `+` between non-literal operands — the shape its own message cites. Operands that all fold to literals in the file stay quiet.
  - `detect-child-process` allowlist guards clear only the value they check: `if (!BRANCHES.includes(branch)) return; execFile('git', ['push', remote, branch])` reports the unchecked `remote`. `includes()` / `has()` count only on a constant allowlist (an array or `Set` literal, or a `const` bound to one); the enclosing-`if` and early-exit (`return` / `throw` / `continue` / `break`) forms agree, including an `else` branch and a guard in an outer block; a positive check that falls through validates nothing. `cp[m](cmd)` with `const m = 'exec'` is the `exec` sink. `reportUnresolvedCommands` no longer reports a fully literal `execSync('npm ci', { stdio })` or `exec('ls', callback)`.
  - `no-zip-slip` accepts the canonical guard — `const p = path.resolve(dest, entry.name); if (!p.startsWith(dest + path.sep)) throw …;` then `p`, and the `path.relative()` spelling — and a guard clause before the join. A join inside the branch where the check failed is reported. `@safe` covers the statement directly below it (block or line comment), not the whole file.
  - `no-arbitrary-file-access` treats `fs.promises.*`, `fs/promises` (default, namespace or named imports, `require('fs').promises`) and `fs` under any local name as file-system sinks; follows a later assignment (`let f; f = req.query.x; fs.readFileSync(f)`); and stops trusting a `safePath`-style parameter name when a caller in the same file passes request input straight into it.
  - `no-weak-hash-algorithm` reports a weak digest compared with `===` / `!==` against a signature/token/hmac/mac/digest-named value (`if (signature === createHash('md5')…digest('hex'))`). The bare-helper `sha256(...)` suggestion is offered only when a `sha256` is callable there, so a file's own `sha1()` helper is no longer rewritten to call an undefined function.

## 5.6.10

### Patch Changes

- **🐛 Fix** — wrong verdicts surfaced by Stryker mutation testing (batch 1)

  - `no-self-signed-certs` reports `globalThis.process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'` and the template-literal spelling `` = `0` ``. Both disable certificate verification exactly like `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'`, which was already reported.
  - `no-toctou-vulnerability` no longer reports `if (!fs.existsSync(dir)) fs.mkdirSync(dir, { 'recursive': true })`: a quoted `recursive` key is the same idempotent option as the unquoted one, which was already exempt.
  - `no-toctou-vulnerability` reports the `fs/promises` spelling of stat-then-use: `const st = await stat(p); if (st.isFile()) await unlink(p);`. The awaited `stat` / `lstat` result was never recognised as a Stats object.
  - `no-unsafe-dynamic-require` tracks the loader returned by `module.createRequire(import.meta.url)` (the `node:module` default import), as it already did for a bare `createRequire(...)`.
  - `detect-child-process` reads a quoted or computed `shell` key: `spawn('ls', ['--', dir], { 'shell': true })` runs through `/bin/sh` exactly like `{ shell: true }`, and is now judged as a shell call.
  - `detect-child-process` resolves a quoted or computed key in a destructured require: `const { 'exec': run } = require('child_process'); run(req.query.cmd)` is now reported like `{ exec: run }`.
  - `no-arbitrary-file-access` follows a path destructured from the request: `const { file } = req.query; fs.readFileSync(file)` is now reported like `const file = req.query.file`.
  - `no-arbitrary-file-access` no longer treats a `path.join` as sanitised because one argument is a `path.basename()` result: `path.join(UPLOAD_ROOT, req.query.folder, name)` escapes the root with `folder = '../../etc'`, and is now reported. A join whose request-derived parts all go through `basename` stays silent.
  - `no-timing-unsafe-compare` reads a `#private` field like a public one: `this.#apiToken === req.query.t` is now reported like `this.apiToken === req.query.t`.
  - `no-math-random-crypto` no longer reads a draw inside a block-bodied arrow as that arrow's value: `const authRetry = setInterval(() => { delay = Math.random() * 1000; })` and an `async (req, res) => { await sleep(Math.random() * 100); }` handler named after auth are silent, as the `function () {}` spelling already was.

## 5.6.9

### Patch Changes

- **🐛 Fix** — `no-unbounded-decompression` resolves zlib bindings through scope

  The rule now reports uncapped decompression reached through an inline
  `require('node:zlib').gunzipSync(...)`, `await import('node:zlib')` (namespace or
  destructured), a TypeScript `import zlib = require('zlib')`, and a decompressor
  destructured from a zlib namespace import. It no longer reports a function
  parameter that shadows an imported `gunzipSync`.

## 5.6.8

### Patch Changes

- **🐛 Fix** — path guards no longer leak across functions; destructured `basename`/`sep` recognised

  `no-arbitrary-file-access` kept its `path.basename()` and `startsWith()` state per variable NAME for the whole
  file, so `const p = …; if (!p.startsWith('/safe/')) throw …` in one function silenced an unguarded
  `const p = req.query.g; fs.readFileSync(p)` in another. The state is now keyed on the scope variable. The
  `startsWith()` guard is also matched on the AST instead of the source text: it must be
  `!<same variable>.startsWith(…)` with a throw/return, placed before the sink, so a guard after the read, or
  `file` matching inside `other.startsWith('/files/')`, no longer counts. The prefix must also be
  separator-anchored (`'/safe/'`, `base + path.sep`, `` `${base}/` ``): `'/safebad/x'.startsWith('/safe')` is
  true, so an unanchored guard is reported, matching `detect-non-literal-fs-filename`. An inline
  `path.join('/uploads', path.basename(req.query.f))`, the mitigation the docs recommend, is no longer reported.

  `detect-non-literal-fs-filename` now accepts `import { basename, sep } from 'node:path'` the way it already
  accepted `path.basename` and `path.sep`.

## 5.6.7

### Patch Changes

- **🐛 Fix** — `detect-child-process` no longer treats `process.execPath` or `process.pid` as attacker input.

  `process` is a taint root because of `process.argv` and `process.env`, but the
  shared taint reader followed every `process.<property>` back to that root. So
  `spawnSync(process.execPath, ['-e', CONSTANT])` and ``execSync(`kill -0 ${process.pid}`)``
  were reported as CWE-78 command injection, while the same call spelled with
  `'node'` was silent. Values the runtime fixes (`execPath`, `pid`, `ppid`,
  `platform`, `arch`, `version`, `versions`, `release`, `config`, `features`) are
  no longer taint. Every other property, including `argv`, `env`, `execArgv` and
  `title`, still is.

## 5.6.6

### Patch Changes

- **🐛 Fix** — detect-non-literal-fs-filename resolves const path bindings through scope, not by name.

  The binding table was a file-wide `Map` keyed on the bare identifier, so the
  last `const` of a given name in the file won everywhere. Two consequences, both
  measured: a path composed entirely of literals was reported as CWE-22 because an
  unrelated `const p` appeared later in the file, and — the serious direction — a
  genuine path traversal went silent when any later `const` of the same name
  existed, including a top-level one in a function containing no fs call at all.
  `reportUnresolvedPaths` could not recover the silenced finding, because the path
  did resolve; just to the wrong initialiser.

  Bindings are now resolved through ESLint's scope analysis, which is what this
  plugin's README already promises. The one-hop and `const`-only restrictions and
  the `Program:exit` deferral are unchanged.

  Also fixes a crash: a `for (const x of …)` head is a `const` declarator whose
  `init` is `null`, and asserting it non-null passed `null` into the taint walker,
  which threw `TypeError: Cannot read properties of null` and aborted the entire
  lint run rather than reporting anything.

- **🐛 Fix** — `no-zip-slip`: recognise the entry-path join when `join`/`resolve`/`relative`/`normalize` is imported by name — `import { join } from 'node:path'` (also `path`, `path/posix`, `node:path/posix`, renamed specifiers) or `const { join } = require('path')`. Previously only the member form `path.join(dest, entry.name)` reported, so ESM code extracting archives was silent. The callee is resolved through its import binding, so a locally defined `join` still does not report.
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.7`

## 5.6.5

### Patch Changes

- **🐛 Fix** — `no-dynamic-require` resolves the loader instead of matching the name `require`

  A binding from `module.createRequire()`, plus `module.require`,
  `require.main.require` and the `(0, require)` idiom, all load a specifier and
  were all invisible. The rule also documents its largest false-negative class:
  `no-weak-hash-algorithm`'s ❌ examples now fire under the default options, and
  unclassified hashes are described as the deliberate trade they are.

## 5.6.4

### Patch Changes

- **🐛 Fix** — `no-deprecated-cipher-method` — correct the report path on a computed subscript.

  fix: `no-deprecated-cipher-method` — correct the report path on a computed subscript. The
  detection gate reads the property through the computed-aware `propertyName()`,
  but the report path re-read it as `(property as Identifier).name`, which is
  `undefined` on a Literal — so `crypto['createCipher'](...)` produced the message
  `crypto.undefined()`, offered `createDecipheriv` (the DECRYPTION constructor)
  for an encryption call, and emitted a suggestion that dropped the quotes and
  referenced an identifier resolving nowhere. The stale "Known False Negatives"
  entry claiming this form is undetected is corrected to describe the gap that
  does remain — a genuinely runtime-chosen key.

## 5.6.3

### Patch Changes

- **🐛 Fix** — two documented-contract violations found by the burgee FP/FN sweep

  - `node-security/no-arbitrary-file-access` now reports whole-value `process.argv`
    and `process.env` paths. `detect-non-literal-fs-filename`'s docs hand this shape
    here by name ("that is `no-arbitrary-file-access`'s question, not this rule's"),
    and neither rule was reporting it, so a documented handoff landed nowhere.

  - `import-next/no-cycle` gains a `verbatimModuleSyntax` option (default `false`).
    Under that TypeScript flag an inline `import { type Foo }` is emitted as
    `import {} from './foo.js'` rather than erased, so the target module is still
    evaluated and the cycle is real. The rule skipped those edges on the stated
    premise that `verbatimModuleSyntax` projects write statement-level `import type`;
    TS1484's own quick-fix offers the inline form instead.

## 5.6.2

### Patch Changes

- **🐛 Fix** — a TypeScript type assertion no longer blanks the two CWE-22 path rules

  `detect-non-literal-fs-filename` and `no-arbitrary-file-access` no longer go silent when a TypeScript type assertion sits on the tainted value. Both rules roll their own taint walker, each a `switch` on `node.type` falling through to `default: return false`, and neither had an arm for any TS-only wrapper — so `as`, `!`, `satisfies` and angle-bracket assertions all blanked the rule. That is not an exotic spelling: `process.env.X` is `string | undefined` under `strict`, so `'/etc/app/' + (process.env.NAME as string)` is the dialect TypeScript forces, and it went quiet while the docs' own worked example — the same line without the cast — is annotated "reported". The gap covered every composition form the docs name (`+`, template literal, `path.join`), and for `no-arbitrary-file-access` it also swallowed the bare whole-value form that is the rule's own Incorrect example. Both walkers now unwrap through the devkit's `unwrapTypeSyntax`, already used by the shared `makeReadsTaintSource` and seven other rules. Assertions are erased at compile time; the runtime was always byte-identical to the reported control.

- **🐛 Fix** — `no-weak-hash-algorithm` missed the `WithRSAEncryption` aliases of MD5 and SHA-1

  `crypto.getHashes()` ships `md5WithRSAEncryption` and `sha1WithRSAEncryption`, and both return output byte-identical to bare `md5`/`sha1` — they are the broken digest, not a signature curiosity. `/\bmd5\b/` and `/\bsha1\b/` could not reach them because `5`→`W` and `1`→`W` are word-char to word-char. The rule was inconsistent with itself as a result: `RSA-MD5` already reported, because the hyphen supplies the boundary, and `ripemd160WithRSA` already reported, because the RIPEMD entry had this exact defect fixed previously. Both patterns now accept the suffixed alias. Verified against all 25 `WithRSA`/`RSA-` digests in `getHashes()`: only the two intended names are newly matched, and no SHA-2/SHA-3 variant is touched.

- **🐛 Fix** — `no-weak-cipher-algorithm` reported only the Triple-DES spellings Node rejects

  The rule matched `3des` and `tripledes` — neither of which is in `crypto.getCiphers()`; both throw `ERR_CRYPTO_UNKNOWN_CIPHER` before encrypting anything — while staying silent on `des3` and `des3-wrap`, which Node does ship and which encrypt successfully. So the only spellings that could ever be a real CWE-327 vulnerability were the only ones going unreported. The cause is a word boundary: `/\bdes\b(?!-ede)/` cannot reach `des3` because `s`→`3` is word-char to word-char, and the 3DES pattern required the literal `-ede`. The pattern now also accepts the `des3` form. Checked against all 51 names in `crypto.getCiphers()`: exactly two verdicts change, both genuinely Triple-DES, and no secure cipher is newly flagged.

- **🐛 Fix** — `no-zip-slip` no longer reports a bare ambiguous extractor that extracts nowhere

  `no-zip-slip` applied its `AMBIGUOUS_EXTRACTORS` disambiguation only to method
  callees. A bare identifier — which carries strictly LESS evidence, having no
  receiver to name an archive at all — skipped the check entirely and reported
  unconditionally, at CWE-22 / CVSS 7.5 / HIGH. So `const out = untar(buf)`, a
  pure in-memory call that takes no destination, imports no `fs` and writes
  nothing, was a HIGH severity path-traversal finding, while the same call
  renamed `extract(buf)` stayed silent because a hardcoded safe-library list
  happens to contain `extract`. The asymmetry was accidental and nothing in the
  docs predicted it.

  The documented harm requires a place to write: Zip Slip "allows an attacker to
  create files outside of the intended extraction directory". A call naming no
  directory creates nothing. An ambiguous bare extractor now needs a destination
  argument before it reports; unambiguous names (`extractAllTo`,
  `extractArchive`) are unaffected, and `unzip(file, dest)` still reports.

  Found by the burgee FP/FN sweep at `packages/compat-oracle/src/tar.ts:103`,
  where burgee had already written an `eslint-disable` for it — the sweep now
  reports that directive as unused.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.5`

## 5.6.1

### Patch Changes

- **🐛 Fix** — `no-shell-injection` now reports `spawn`/`spawnSync`/`execFile`/`execFileSync` when a truthy `shell` option routes an interpolated command string through `/bin/sh`. The rule matched only `exec`/`execSync`, so the shape its own docs print as incorrect — ``spawn(`tar -xzf ${archivePath}`, { shell: true })`` — went unreported by every rule in the plugin. Without a `shell` option these functions stay silent, since an interpolated program name is CWE-114 and belongs to `detect-child-process`.

## 5.6.0

### Minor Changes

- **🐛 Fix** — `no-weak-hash-algorithm` sees `ripemd160`, not just `ripemd`

  The pattern was `/\bripemd\b/i`. There is no word boundary between `d` and
  `1`, so it could not match `ripemd160` — the canonical spelling, and the one
  the rule's own docs use in their ❌ Incorrect block:

  ```ts
  const ripemdHash = crypto.createHash('ripemd160').update(data).digest('hex');
  ```

  `crypto.getHashes()` ships this digest under five names: `ripemd`,
  `ripemd160`, `rmd160`, `RSA-RIPEMD160` and `ripemd160WithRSA`. The old pattern
  matched the bare alias and the hyphenated `RIPEMD-160`, and missed
  `ripemd160`, `rmd160` and `ripemd160WithRSA`. The sole locking test used
  `createHash("ripemd")`, which is why the gap survived — that spelling is real,
  so this was a coverage hole rather than dead code.

  **This rule now reports where it did not before**, at every option setting
  including `reportUnclassifiedHashes`. RIPEMD-160 has no practical collision
  attack, so the impact is lower than an MD5 or SHA-1 miss, but the rule
  advertises RIPEMD coverage in its description and demonstrates it with the one
  spelling it could not see.

## 5.5.0

### Minor Changes

- **✨ Feature** — detect Diffie-Hellman and ECDH parameters below a safe strength

  New rule `no-weak-dh-parameters` (CWE-326), error in `recommended`.

  The plugin declares `crypto` as part of its target surface and had no rule that
  named a single Diffie-Hellman API. `createDiffieHellman`,
  `createDiffieHellmanGroup`, `getDiffieHellman`, `diffieHellman` and
  `createECDH` appeared nowhere in its sources while the published API-surface
  coverage figure said 70% — a figure that turned out to be a hand-typed constant
  rather than a measurement.

  A _named_ Diffie-Hellman group is a fixed prime, so the expensive part of
  breaking it is paid once and then every session using that group falls cheaply.
  That is Logjam (CVE-2015-4000): `modp1` is 768-bit and `modp2` is 1024-bit.

  Reports three argument shapes, each resolved through at most one `const` alias
  so that naming the parameter does not hide it:

  - `getDiffieHellman(name)` / `createDiffieHellmanGroup(name)` — MODP group
    below `minPrimeBits` (default 2048)
  - `createDiffieHellman(bits)` — numeric prime length below the floor
  - `createECDH(curve)` — a curve with a field size under 224 bits

  Deliberately silent on an unrecognised group name (a future RFC group must not
  become a finding by being unknown), on the `createDiffieHellman(prime, encoding)`
  overload (that prime is chosen elsewhere and reading it is not something a
  structural rule can do), and on a computed name.

  Configurable via `minPrimeBits`, `additionalWeakCurves` and `allowInTests`.

## 5.4.4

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

## 5.4.3

### Patch Changes

- **🐛 Fix** — A computed or quoted property key is still the same property.

  Eight sites across seven rules read a key through
  `X.key.type === Identifier` before touching `X.key.name`, so
  `{ ['shell']: true }` and `{ 'shell': true }` named nothing while
  `{ shell: true }` named the same property. All eight now use
  `objectKeyName`, which returns an Identifier's name only when the key is
  not computed, and any statically-known string otherwise.

  `detect-non-literal-fs-filename` needed more than the helper. A
  `prop.computed` bail sat before the key was ever read, so a destructured
  require was matched in two spellings and missed in the third:

      const { readFile } = require('fs')              reported
      const { 'readFile': read } = require('fs')      reported
      const { ['readFile']: read } = require('fs')    silent

  The third now reports. A key chosen at runtime — `const { [k]: read }` —
  still names nothing readable and is still skipped.

  `detect-child-process` also stops missing the template spelling of the
  argv separator: ``spawn(cmd, [`--`])`` passes the same separator as
  `spawn(cmd, ['--'])`.

  Three rules are fully clear of the subscript blind spot as a result:
  `detect-non-literal-fs-filename`, `no-insecure-rsa-padding` and
  `no-self-signed-certs`. The remaining seven carry a second gate and are
  tracked separately.

## 5.4.2

### Patch Changes

- **🐛 Fix** — `md5(user['password'])` weighs the same evidence

  `no-weak-hash-algorithm` decides whether a weak hash is being used on a
  credential from the name of the value being hashed, and read that name on the
  dotted spelling only — so a subscripted field carried no evidence and the
  finding was dropped. A destructuring target still names no single field, and
  is pinned as such.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.2`

## 5.4.1

### Patch Changes

- **📚 Docs** — detect-non-literal-fs-filename records why its own `safePattern` looks like a false positive

  `path.resolve(SAFE_DIR, path.basename(userInput))` — the remediation this rule
  prints — reports when it is probed as a fragment with `SAFE_DIR` declared
  nowhere. That reads as the rule rejecting its own advice, and the fix it
  suggests (weakening the `path.basename` sanitiser) is one the rule's header
  already documents as an edit that looks correct and is not.

  Measured: the report is `containsFreeVariable` firing on the undeclared name,
  not taint surviving the `resolve` wrapper. The discriminator is a snippet with
  no taint at all —

  ```js
  fs.readFileSync(path.resolve(SAFE_DIR, 'notes.txt')); // undeclared SAFE_DIR — still reports
  ```

  Declare or import `SAFE_DIR` and the remediation is accepted verbatim.

  No behaviour change. The header block gains the entry, and `path-guards.test.ts`
  pins both directions — two valid cases for the remediation (declared base and
  imported base) and the literal-second-argument CONTROL above — each
  mutation-verified to fail when the mechanism it covers is reverted.

- **🐛 Fix** — require-dependency-integrity renders a tagged template whole

  `@typescript-eslint` 8.68.0 changed `TemplateElement.value.cooked`: 8.54.0
  typed it `string` and emitted the RAW text for an escape it could not cook,
  8.68.0 types it `string | null` and emits `null`. Both directions were verified
  against a real 8.54.0 install, not read off a changelog.

  `require-dependency-integrity` visits `TemplateLiteral`, so it sees the quasis of
  tagged templates, and a null `cooked` truncated the rendered text — an
  unprotected CDN `<script>` could survive it. Both quasi reads fall back to
  `raw`. `detect-non-literal-fs-filename` and `const-value` are handed argument
  nodes instead, where a tagged template arrives as `TaggedTemplateExpression` and
  an untagged one with a bad escape is a parse error, so they assert.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.1`

## 5.4.0

### Minor Changes

- **🐛 Fix** — five rules now see `o['k']` as the same access as `o.k`

  - `detect-child-process` — `cp['spawn']('bash', ['-c', cmd])`
  - `detect-non-literal-fs-filename` — `fs['readFileSync'](req.query.p)`
  - `no-arbitrary-file-access` — `fs['readFileSync']`, `path['join']`
  - `require-secure-credential-storage` — `AsyncStorage['setItem']('apiKey', key)`,
    `Object['assign'](process.env, { … })`
  - `require-storage-encryption` — `fs['writeFile']('creds.json', password)`

  The credential fixes live in `credential-evidence.ts`, which both storage rules
  read, so one change closed both.

  Command injection is not less injectable for being minified, and a credential
  written to disk unencrypted is unencrypted either way.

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

- **🐛 Fix** — twenty-one Node rules read a member spelled with a string subscript

  `cp['spawn']`, `crypto['createCipheriv']`, `fs['writeFileSync']`,
  `zip['extractAllTo']`, `b['readUInt8']`, `process['env']` — every one reaches
  what its dotted spelling reaches, and twenty-one rules compared
  `property.name` before asking what the property was.

  Four tests had pinned the miss, and three of them were pinning a false
  POSITIVE rather than a gap:

  - `crypto['createHmac']('sha1', …)` was reported as a weak hash, while the
    dotted form carries a documented HMAC exemption.
  - `process.env['HOME']` was reported as a TOCTOU race, though it names the
    same per-user namespace `process.env.HOME` does — no other user can win it.
  - `process["env"].SESSION_TOKEN = t` was NOT reported as a credential in the
    environment, because `env` behind a bracket was called "not provably
    process.env".

  The genuinely unknowable form — a name chosen at runtime, `crypto[make](…)` —
  is pinned as the refusal in each rule touched.

- **🐛 Fix** — `fs['writeFileSync'](p, data)` writes the same file as `fs.writeFileSync`

  `no-data-in-temp-storage` read the fs method name off `property.name`, so a
  subscripted write into a temp path went unreported.

- **🐛 Fix** — crypto, temp-storage and zip-slip gates read a subscripted method

  `crypto['createHash'](algo)` selects the algorithm at runtime exactly as
  `crypto.createHash(algo)` does, `path['join'](os.tmpdir(), …)` builds the same
  path, and `zip['extractAllTo'](dest)` extracts to the same destination.

  `no-data-in-temp-storage` also carried a hand-rolled workaround that appended
  a quoted key to a module binding by hand, compensating for the resolver's
  refusal of computed members. The resolver handles it now, so the workaround is
  deleted rather than left to drift from what it was compensating for.

- **🐛 Fix** — `presented['localeCompare'](stored)` is the same non-constant-time compare

  `no-timing-unsafe-compare` resolved the comparison method off `property.name`,
  so a subscripted `equals`/`startsWith`/`localeCompare` against a stored token
  leaked the same timing signal unreported.

- **🐛 Fix** — buffer, zlib and provenance gates resolve a subscripted member

  A member spelled `o['k']` reaches exactly what `o.k` reaches, and these gates
  compared `property.name` before asking what the property was. They now resolve
  through the devkit's `propertyName`, which still abstains on the one shape that
  genuinely cannot be resolved: a key chosen at runtime, whose name is not
  statically known.

- **🐛 Fix** — buffer, AEAD and length-prefix gates read a subscripted method

  `b['readUInt8'](0)` reads the same bytes, `crypto['createDecipheriv'](…)`
  opens the same unauthenticated decipher, and `chunk['readUInt32BE'](0)` is the
  same attacker-controlled length prefix.

- **🐛 Fix** — `stats['isFile']()` asks the same question of the same stat

  `no-toctou-vulnerability` matched the stat predicate on `property.name`, so a
  fully subscripted check-then-use race went unreported.

- **🐛 Fix** — `zlib['gunzip'](body, cb)` is the same uncapped decompression

  `no-unbounded-decompression` resolved the zlib method off `property.name`, so
  the subscripted spelling buffered the same unbounded output unreported.

- **🐛 Fix** — `child_process['exec'](cmd)` spawns the same shell

  `no-shell-injection` took the function name off `property.name`, so a
  subscripted `exec`/`execSync` on a required `child_process` never matched the
  shell-sink list.

- **🐛 Fix** — `module['require'](x)` loads the same module

  `no-dynamic-dependency-loading` matched the loader on `property.name`, so the
  subscripted spelling of `module.require` and `require.main.require` passed an
  attacker-controlled specifier unreported.

- **🐛 Fix** — `Object['assign'](process.env, req.body)` is the same env injection

  `no-env-injection` matched the merge on `property.name`, so the subscripted
  spelling copied every request key into the environment — PATH, NODE_OPTIONS
  and LD_PRELOAD included — unreported.

- **🐛 Fix** — timing-compare, LDAP-adjacent and command gates read a subscripted member

  `crypto['timingSafeEqual']`-adjacent constant lookups, `cp['spawn'](…)` and
  `obj['execaCommand'](`git clone ${url}`)` all name what their dotted spellings
  name. The deliberate refusal of `o[k]` — an identifier key under brackets is a
  VARIABLE, not a property name — is preserved, since `propertyName` returns null
  for exactly that.

- **🐛 Fix** — TOCTOU roots, secure deletion and CSPRNG checks read a subscripted member

  `os['homedir']()` names the same per-user root, `Reflect['deleteProperty'](rec,
  'password')` unbinds the same secret without scrubbing it, and
  `crypto['randomBytes'](n)` is the same CSPRNG call.

- **🐛 Fix** — an alias to Math.random is found through either spelling

  `{ ['next']: Math.random }` declares the slot `{ next: … }` declares, and
  `rng['next']()` reads it. Both halves — the object KEY and the member READ —
  were pinned as valid side by side, so a token drawn from `Math.random` through
  a renamed alias went unreported either way.

- **🧹 Refactor** — crypto, fs and archive reads distinguish an unnameable key from an unknown one

  `SET.has(propertyName(node) as string)` reaches the right answer for the wrong
  reason. `propertyName` returns `string | null` because `o[k]` names a property
  the AST cannot read, and that is not the same answer as "named, and not one of
  these" — the cast collapses both, and `Set.prototype.has(null)` being false is
  what made it look correct.

  33 sites across 18 files now ask the two questions separately, via
  `namesOneOf` / `memberPropertyName` from the devkit or an explicit `!== null`.

  No rule behaviour changes: this package's test count and coverage are unchanged.

- **🐛 Fix** — `path['basename'](userPath)` sanitizes, and is no longer reported

  Six gates in `detect-non-literal-fs-filename` read
  `property.type === Identifier` alongside a `propertyName(...)` call — strictly
  narrower, and evaluated first — so the resolver never ran. `path.basename()`
  is the remediation this rule's own message recommends, which made the rule
  report code that had taken its advice.

  Measured both ways: 1 finding before, 0 now, while `path[pick](...)` still
  reports, because a key chosen at runtime cannot be shown to be `basename`.

- **🐛 Fix** — `b['readUInt8'](0, true)` reaches the bounds-check visitor

  `no-buffer-overread` selected its visitor with
  `CallExpression[callee.computed=false][callee.property.type="Identifier"]`, so
  the subscripted spelling never reached the rule at all — the blind spot was in
  the SELECTOR STRING rather than in a guard the body could be read for.
  `Buffer['alloc'](n)` was missed the same way.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.0`

## 5.3.1

### Patch Changes

- **🐛 Fix** — Add an install-size badge to the README prelude, linking to each package's packagephobia page. npm renders the README from the last publish, so a badge only appears on npmjs.com after a release.

  Install size rather than bundle size: bundlephobia measures a browser bundle,
  and nobody bundles an ESLint plugin into one, so the number would describe no
  real cost. It was also returning `429` for every package, `react` included.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.2`

## 5.3.0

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

- **✨ Feature** — **🐛 Fix** — `no-ssrf` reads a request by SHAPE, not by the name `req`

  The rule decided whether a value came from an HTTP request by looking at the
  spelling of the binding it came from. A handler written `(request, reply)` —
  Fastify's own convention — or `(event)` on Lambda was invisible to it, and a
  local array called `req` was treated as untrusted input.

  It now asks a structural question: is this a read of `.query` / `.params` /
  `.headers` / `.cookies` (or API Gateway's `queryStringParameters` /
  `pathParameters` / `multiValueHeaders`) off something that ARRIVED as a
  parameter? A request is handed to you; it is not constructed locally, whatever
  it is called.

  `body` needs one more level of depth before it counts, because `body` is also
  the commonest property name in this ecosystem.

  If you have narrowed `requestRoots` yourself, your list still wins — the
  shape-based path applies only while that option is at its default.

- **✨ Feature** — **🐛 Fix** — `no-ssrf` identifies an HTTP client by its module, not its variable name

  The rule matched the local binding against a set of names — `axios`, `got`,
  `http`, `request`, `superagent`, `undici`, `needle`. Those are package names,
  which makes them look like a published contract. They are not: the thing being
  matched was the name **you** chose for the import.

  Wrong in both directions:

  - `import axiosClient from 'axios'` matched nothing, so the rule was **silent**
    on an ordinary aliased import.
  - A local `const request = { … }` matched, and any call on it was reported as
    an outbound HTTP request.

  It now resolves the import — `axios.get()` and `axiosClient.get()` are both
  recognised, and a local variable borrowing the name is not. Both directions are
  pinned by sealed cases.

  **You may see new findings** where a client is imported under an alias, and
  **fewer** where a local binding shares a package's name.

  What stays hardcoded, and now says why: `fetch` is WHATWG's, the method names
  are HTTP's (RFC 9110), and `URL` / `hostname` / `host` are the WHATWG URL
  interface — all under a `@vocabulary` citation.

- **✨ Feature** — **✨ Feature** — `no-zip-slip` gains `archiveEntryFields`

  The rule carried seven guesses at what an archive library calls the property
  holding an entry's path. The set of libraries a project uses was ALREADY
  configurable via `archiveModules`, so the set of field names had to be too:
  hard-coding seven names and calling it complete was an assertion about somebody
  else's dependency list.

  `archiveEntryFields` REPLACES the default:

  ```json
  "node-security/no-zip-slip": ["error", { "archiveEntryFields": ["archivedAs"] }]
  ```

  The default also loses two entries. `relativePath` and `pathname` were in it
  with no library behind either — `pathname` is a URL property — and no test
  exercised them. The remaining five each cite the library they come from:
  `name` (node-stream-zip), `path` (unzipper, tar, decompress), `fileName`
  (yauzl), `entryName` (adm-zip), `filename` (unzip-stream).

### Patch Changes

- **🐛 Fix** — `no-unsafe-buffer-alloc` has fixtures for the `countNames` option

  `countNames` is what separates `new Uint8Array(bytes)` — a copy — from
  `new Uint8Array(n)` — an allocation, so a codebase spelling its size `nbytes`
  had its allocations read as copies. The option now has the pair that proves it:
  one fixture where the default vocabulary misses the allocation, and one where
  naming the spelling reaches it.

- **🐛 Fix** — **🐛 Fix** — `require-secure-credential-storage` no longer reads configuration as a credential

  `namesACredential` matched by substring, so `process.env.TOKEN_SIGNING_ALG = 'RS256'`
  reported storing a token in the environment. It names an algorithm.

  Clustering 26,434 findings from 158 repositories made this the largest single
  false-positive shape the rule produces: **110 instances of that one line**.

  A name whose last word is configuration — `alg`, `expiry`, `ttl`, `type`, `name`,
  `header`, `issuer`, `url` and similar — describes a credential rather than holding
  one. Only the final segment is tested, so `API_TOKEN`, `CLIENT_SECRET` and
  `DB_PASSWORD` still match on their own tails and nothing is narrowed for a real
  secret.

- **🐛 Fix** — `no-mutable-exports` resolves bindings instead of grepping the file text

  The `export { x }` path built a regex from the declarator's name and tested it
  against the whole source. That reported on the characters appearing in a
  comment or a string, reported a local `let x` when the file re-exported some
  other module's `x`, reported a function-scoped `let` colliding with an
  exported name, and missed every export it could not spell: a multi-specifier
  list, a rename, and a destructured declarator. It now resolves the specifier
  through the scope chain to the declaration it actually names.

  `no-env-injection` gains `requestRootNames`, which REPLACES the request-root
  list that `extraRequestRoots` could only grow.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.0`

## 5.2.3

### Patch Changes

- **🐛 Fix** — `no-timing-unsafe-compare` reported AST discriminant comparisons.

  ```js
  statement.expression.operatorToken.kind === SyntaxKind.EqualsToken;
  ```

  flint-fyi/flint, `packages/ts/src/rules/errorSubclassProperties.ts:56` — a
  TypeScript AST comparison inside their own lint rule, reported because the
  identifier carries `token`.

  `kind`, `type`, `flag`, `category` and their plurals join the non-secret tails.
  A discriminant an enum assigns is never a value an attacker guesses a byte at a
  time, and only the last word of the identifier is tested, so `tokenKind` is
  excluded while `kindToken` still reports.

- **🐛 Fix** — five false positives found by scanning real repositories.

  `no-improper-sanitization` reported every string literal nested inside an
  array in a response payload. The safety walk already climbed through arrays,
  but the check that decides whether the composed text is developer-authored
  did not handle `ArrayExpression`, so the literal fell through to a test that
  asks only whether it contains a dangerous _character_ — and `'` is one.
  `Response.json([{ children: [{ text: "You don't have permission…" }] }])`
  was a CWE-116 finding on the apostrophe.

  Its message was also wrong: `unsafeReplaceSanitization` is reported from
  exactly one place, a string carrying unescaped markup into a sink, and never
  from a `replace()` call. It now says what it detected.

  `no-weak-hash-algorithm` reported any call to a function named `sha1`, `md5`,
  or `md4`, including one defined in the same file. A helper named `sha1` that
  computes `createHmac("sha1", secret)` was reported as a CRITICAL CWE-327, and
  its suggestion rewrote the call to `sha256(...)` — renaming a local function
  out of existence while changing no algorithm. HMAC-SHA1 does not inherit
  SHA-1's collision weakness. Calls to locally-defined helpers are now skipped;
  whatever the body really uses is still reported where it is written.

  `no-hardcoded-credentials` reported OAuth route paths as CRITICAL CVSS 9.8
  hard-coded credentials tagged SOC2/PCI-DSS/HIPAA/GDPR. Two checks have to
  agree before it fires and both said yes for the wrong reason: the property
  name ends in `token`, and slashes plus digits clear the two-character-class
  shape test. `isSecretShaped` now rejects a URL or an absolute path — an
  endpoint is the address of a secret, not the secret. Connection strings are
  unaffected: `protocol://user:pass@host` is matched structurally before shape
  is consulted, and the new guard refuses any URL carrying userinfo.

  `no-math-random-crypto` reported `generateRequestId` — the log-correlation id
  factory in arangodb/arangojs, and the single finding in that whole repository.
  `/generate.*id/i` is the loosest entry in its function-name list and matches
  the most common identifier factory in Node. An id qualified by a correlation
  word (`request`, `trace`, `span`, `message`, `element`…) is now subtracted, in
  the shape the rule already uses for `code` and `key`. `generateSessionId` and
  `generateId` still report.

  Review found two residual gaps in the first pass of these fixes, both closed
  here. Skipping every locally-defined helper in `no-weak-hash-algorithm` opened
  a false negative — a local `sha1()` that really calls `createHash("sha1")`,
  feeding a session token, went silent in the default mode. The skip is now gated
  on `createHmac` evidence rather than on the binding being local. And
  `no-improper-sanitization` still reported when a JSON primitive sat beside the
  string, because `isSafeText` accepted only strings: `res.json([{ id: 1, text:
  "You don't have permission" }])` was still a finding. Numbers, booleans, `null`
  and array holes cannot carry markup and are accepted; a regex literal is not,
  because its source can.

  A second review pass found both narrowing guards still too wide. The
  correlation-id subtraction in `no-math-random-crypto` suppressed
  `generateRequestTokenId`, which carries `token` and matches
  `/generate.*token/i` on its own; a crypto word anywhere in the name now
  outranks the correlation word. And `no-hardcoded-credentials` treated any
  single-slash-prefixed value as a route, so a secret starting with `/` — `/` is
  in the base64 alphabet — was suppressed before the shape checks ran. A route is
  made of route-shaped segments, and a lone segment mixing case and digits is a
  key rather than a path.

  `skipTestFiles` required a hyphen before `tests`/`specs` in a directory name,
  so `integration_tests/` did not count. That is the HMPPS house layout across
  the UK Ministry of Justice estate, and it made `detect-object-injection` report
  thirteen times inside `integration_tests/builders/` and
  `integration_tests/pages/` — test builders and page objects linted as
  production code. Underscore is now an accepted separator; `latest` and
  `manifest` still are not directories of tests, since neither has a separator
  before its final `est`.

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

## 5.2.2

### Patch Changes

- **🐛 Fix** — Two detections `eslint-plugin-security` has and we did not, plus a false positive in test files. ([#685](https://github.com/ofri-peretz/eslint/pull/685))

  `crypto.pseudoRandomBytes()` is now reported by `no-math-random-crypto`
  (CWE-338). Unconditional, unlike the `Math.random()` path in the same rule:
  Math.random has legitimate non-security uses — jitter, sampling, a DOM id — so
  that path gates on surrounding names, whereas `pseudoRandomBytes` has exactly
  one meaning and was deprecated in Node 4 for being mistaken for the secure one.

  The deprecated `noAssert` argument is now reported by `no-buffer-overread`
  (CWE-125). Distinct from that rule's existing CWE-126 work: the offset may be
  perfectly ordinary and the caller has switched off the check that would catch it
  being wrong. Covers `readX(offset, true)`, `readUIntBE(offset, len, true)` and
  the `writeX` forms.

  `no-shell-injection` now skips test files — on alphagov/govuk-mobile-backend it
  reported a test invoking its own build script through `execSync`.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.2`

## 5.2.1

### Patch Changes

- **🐛 Fix** — Scaffolding for tests is now recognised as test material, and `no-math-random-crypto` allows test files by default. ([#671](https://github.com/ofri-peretz/eslint/pull/671))

  `testUtils/`, `test-utils/`, `testing/`, `test-helpers/` and their siblings hold
  the builders and fake objects a suite consumes. They appear in six of the eight
  public repositories in the current sample, and none of them was recognised. The
  pattern is spelled out rather than matched as a prefix, because `test` also
  starts `testimonials`.

  `no-math-random-crypto` defaulted to reporting in test files. A fake OIDC user
  whose `session_state` is filled with `Math.random()` is what a test double looks
  like, and the suggested fix — use `crypto.getRandomValues` — makes a fixture no
  safer. The rule's subject is unpredictability at runtime and a fixture has no
  runtime. Set `allowInTests: false` to restore the old behaviour.

  Together these take City-of-Helsinki/haitaton-ui from 4 findings to 0 across
  61.7 KLOC.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.1`

## 5.2.0

### Minor Changes

- [#659](https://github.com/ofri-peretz/eslint/pull/659) [`f3f9152`](https://github.com/ofri-peretz/eslint/commit/f3f915220bf2bc1f74b599601f80297b8a432918) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-weak-hash-algorithm` sees twelve more spellings of "this is a credential".

  An adversarial wave hashed seventeen common credential identifiers with MD5 and
  found **twelve silent**. Every one is CWE-327:

  ```
  passphrase  passPhrase  otp  mfaCode  pinCode
  masterKey  securityAnswer  seedPhrase  mnemonic
  ```

  `no-math-random-crypto` had the same gaps — the two rules keep separate lists,
  so a spelling missing from one is not missing from the other by construction.
  `passphrase` and `mnemonic` are added there too.

  `seedPhrase` and `mnemonic` are the worst of them — an MD5 digest of a wallet
  recovery phrase is about as bad as this rule gets.

  The additions are chosen against `makeNameTest`'s mechanics rather than by
  feel. An entry under six characters matches **whole words only**, so `pwd`
  reads `pwd` and `userPwd` and cannot collide inside a longer word. Entries of
  six or more also match as a substring of the joined identifier, which is why
  the compounds are listed whole — `pincode`, not `pin`.

  **`pwd`, `pass` and `pin` are deliberately absent.** `pwd` was added first — the
  commonest short spelling of "password", and the highest-value entry on paper.
  A wider FP control then caught `pwdDirectory`, `pwdPath` and `currentPwd` all
  reporting CWE-327 over ordinary filesystem code: in Node, `pwd` is also the
  working directory. `password` has no second meaning; `pwd` does, in exactly the
  ecosystem this plugin targets. Those three are now `valid` fixtures. Both are ordinary words in code
  that has nothing to do with credentials — a test `pass`, a `pin` on a map — and
  both are short enough to match whole words. The compound forms that _do_ mean a
  credential are covered by their full spelling, the same trade the list already
  makes for `cert` versus `certificate`.

  Measured on the pinned 8-repository corpus: **925 findings before, 925 after**.
  Pure recall, no cost on real code. The FP control in the new test is the half
  that proves it — `passenger`, `bypassRoute`, `pinnedTabs`, `mapPin`,
  `passingTests` and `seedData` all stay silent.

## 5.1.3

### Patch Changes

- [#650](https://github.com/ofri-peretz/eslint/pull/650) [`cf0dcbb`](https://github.com/ofri-peretz/eslint/commit/cf0dcbb17eab864157a76a5c113688fa050853a6) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Release notes now list every pull request in the release.

  The changeset text says what changed in our words, which is the right thing to
  lead with. It does not answer the question a consumer actually arrives with —
  _which_ PRs are in the version I just installed — and that is the question asked
  by someone whose reported false positive stopped appearing, or by someone
  deciding whether an upgrade is worth it.

  `scripts/prs-since-release.ts` reads the package's own tags, walks the commits
  that touched that package since its previous release, and lists the squash-merge
  PRs. Per-package, because the repo's tags interleave every package and the
  question is always about one of them. Sorted by `-v:refname` so 5.1.10 ranks above
  5.1.9 rather than lexically below it, which would silently truncate the range to a
  single release.

  It reads git rather than the GitHub API: the tags and subjects are already in the
  checkout, and an API call would need a token and a rate-limit budget inside a
  matrix job that runs once per package.

- [#654](https://github.com/ofri-peretz/eslint/pull/654) [`681d998`](https://github.com/ofri-peretz/eslint/commit/681d998118e8248337ab3f55a0e6da1f21fc13dd) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - A visible origin beats a wire-shaped name.

  `no-unsafe-buffer-alloc` reported a PNG writer three times — `new Uint8Array(4 +
  data.length)` and `new Uint8Array(bytes.length + chunk.length)` — as CWE-789, "the
  allocation size is read off the wire, so the peer picks it". The file never touches
  a socket. Found on IGNF/cartes.gouv.fr-entree-carto, a French government mapping
  site that runs this plugin.

  Two changes, both applying reasoning the rule already had:

  `data` leaves `WIRE_NAMES`, for the reason `bytes` did. Every name on that list
  must denote a BUFFER; `data` is the most generic parameter name in JavaScript and
  denotes one only sometimes. Renaming the parameter silenced the finding, which is
  the definition of a name-inference false positive.

  And where an identifier resolves to a **local variable**, the rule now follows the
  initializer instead of trusting the spelling. A name is evidence only where the
  origin is invisible — a parameter, or a binding this file never declares. This is
  the same move the `Buffer` case already made, generalised: `const chunk =
  buildPngChunk('pHYs', phys)` is answered by looking at what `chunk` is, not at what
  it is called.

  Recursing rather than bailing keeps the true case: `const chunk = req.body.raw`
  still reads wire, now for a reason rather than a spelling. Both CWE-770 corpus
  fixtures still detect, and a `chunk` parameter or an undeclared `chunk` still
  reports.

## 5.1.2

### Patch Changes

- [#635](https://github.com/ofri-peretz/eslint/pull/635) [`0d30b1c`](https://github.com/ofri-peretz/eslint/commit/0d30b1c1b900c4664b7f67aebb87c6e5ee9f6bf4) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Five false positives that would have shipped a false claim.

  The 2026-08-22 adoption-campaign hand-verification run read every finding in
  source before judging it: 8 candidates on open-source repos cloned at HEAD, 7
  false positives. Each of these would have gone to a stranger's repo under our
  name.

  - `jwt/require-algorithm-whitelist` reported a bare `verify(a, b)` in files
    with no JWT in them — LavaMoat's `packages/harden` twice, and shardeum's
    `debugMiddleware.ts`, where it is a Shardus ed25519 signature check. The
    callee's own binding is now resolved: a local declaration, or a binding to a
    non-JWT specifier, is not a JWT call.
  - `secure-coding/no-hardcoded-credentials` rated a public EVM address CVSS 9.8
    "Hard-coded Secret key". `0x` + exactly 40 hex is the published half by
    construction; a 64-hex private key still reports.
  - `node-security/no-weak-hash-algorithm` reported an X.509 certificate
    thumbprint, which Azure AD/MSAL mandates as the SHA-1 `x5t` header, and a
    log-correlation ticket whose only security signal was the word `sign` in the
    enclosing RPC method's name.
  - `node-security/no-math-random-crypto` fired six times on one log-ticket
    idiom, reading `hash` and `code` out of JSON-RPC method names one and two
    function boundaries away from the draw.
  - `secure-coding/no-missing-authentication` flagged `get('/is-alive')` at CVSS
    9.8. A liveness probe is unauthenticated on purpose.

  Every fix carries a lock that fails on the unfixed rule, and a positive control
  that fails if the rule stops detecting the real thing.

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

## 5.1.1

### Patch Changes

- [#589](https://github.com/ofri-peretz/eslint/pull/589) [`89f4b6d`](https://github.com/ofri-peretz/eslint/commit/89f4b6d5cfda758e49be299ceed1aa32c490e65c) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-timing-unsafe-compare` no longer treats a route as a credential.

  `DEFAULT_NON_SECRET_TAILS` already carried `address` on the reasoning that a
  trailing word can mark a value as a location rather than a secret. The rest of
  that idea was missing, so this fired on Shopify/cli's OAuth callback server:

  ```js
  if (requestUrl.pathname !== STORE_AUTH_CALLBACK_PATH) {
    /* 404 */
  }
  ```

  `requestUrl` derives from `req.url`, so one operand is attacker-readable and the
  other is not — the taint shape the rule reports on. The name carries `auth`
  because it belongs to an auth _flow_; the value is a route, and timing a route
  match leaks nothing. CWE-208 at CVSS 5.9 on request routing.

  Added: `path`, `paths`, `pathname`, `pathnames`, `endpoint`, `endpoints`,
  `route`, `routes`, `hostname`, `host`, `port`, `origin`.

  `url` and `uri` are deliberately **not** tails — a presigned URL carries its
  signature in the query string and is itself the credential, so `signatureUrl`
  must keep reporting. Pinned as an FN guard, alongside `STORE_AUTH_CALLBACK_TOKEN`
  which proves the tail is what excludes rather than the `auth` word.

  Verified on the pinned corpus: this rule drops from 1 finding to 0, total
  42 → 41.

## 5.1.0

### Minor Changes

- [#581](https://github.com/ofri-peretz/eslint/pull/581) [`ab9c48a`](https://github.com/ofri-peretz/eslint/commit/ab9c48a651803d95faeb2257a77cbceec95badbf) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `detect-child-process` no longer calls a shell-free spawn "command injection".

  `spawn`, `execFile` and `fork` default to `{ shell: false }`. When the executable
  name is attacker-steerable the defect is real, but it is process control, not
  shell-metacharacter injection — and the rule reported it as CWE-78 at CVSS 9.8
  with the advice _"use execFile/spawn with `{shell: false}`"_, which is what the
  reported line already did. Remediation that is a no-op on the line it is attached
  to is a finding nobody can act on.

  Measured against eslint-plugin-security's own `valid` corpus, this fired on 11 of
  their 19 valid cases for this class — the single largest source of our findings
  on code a competitor labelled clean.

  Those findings now report **`untrustedProgram`** — CWE-114, HIGH — whose fix is
  to resolve the name against an allowlist of permitted executables. Nothing
  becomes silent and nothing new is reported: the same calls report, saying what is
  actually true about them. `exec`/`execSync`, an explicit `shell: true`, a literal
  shell binary (`spawn('bash', ['-c', …])`) and eval flags (`-c`, `-e`, `/c`) all
  still report CWE-78, because a shell really is in the picture.

  If you match on `messageId`, add `untrustedProgram` alongside
  `childProcessCommandInjection`. The rule's own docs already described this split
  correctly — the code was the half that disagreed.

- [#583](https://github.com/ofri-peretz/eslint/pull/583) [`ccf90e6`](https://github.com/ofri-peretz/eslint/commit/ccf90e634c8a92e9cef201a4544576afe7aab176) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `detect-non-literal-fs-filename` now sees through a computed key.

  `readFileSync(cfg[prop])` was silent while `readFileSync(dir)` reported — the
  weaker evidence produced the louder verdict. A computed key selects _which_
  value you get, so an unknowable key makes the result unknowable however
  well-known the object is; `containsFreeVariable` simply had no MemberExpression
  case and never visited the key.

  The object is deliberately not walked. ESLint resolves no Node globals by
  default, so `process` reads as a free variable and recursing into the object
  would report every `process.env.HOME` in existence. Static keys name one fixed
  slot and are left to the checks that already own them — `import.meta.url` stays
  quiet.

  Measured over the 20-repository real-source corpus — 21,394 files, 3.10M lines —
  this rule reports **0 findings**, unchanged by the new branch. Because the branch
  only ever adds a `true`, findings can only increase, so zero after means zero
  before: the recall came with no new noise.

  This closes the last uncovered case on eslint-plugin-security's own must-detect
  corpus, taking weighted parity to **51/51 (100%)** with `fires-on-valid`
  unchanged.

### Patch Changes

- [#584](https://github.com/ofri-peretz/eslint/pull/584) [`ef52590`](https://github.com/ofri-peretz/eslint/commit/ef52590a1eb212ee5a66cb69da579ac69a2c778d) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `detect-child-process` no longer reads `-c` as an eval flag for every binary.

  `usesShell` treated any of `-c`, `-e`, `/c` in argv as proof that the next entry
  is source text, whatever program was being run. But a flag only means what the
  program parsing it says it means. Found on the 20-repository real-source corpus,
  in n8n's `scripts/dev-up.mjs`:

  ```js
  execFileSync('gh', [
    'codespace',
    'ports',
    'visibility',
    `${port}:org`,
    '-c',
    name,
  ]);
  ```

  `-c` there is gh's own `--codespace`. Every argv entry is a literal or a template
  of literals, no shell is anywhere near it, and the rule reported CWE-78 command
  injection at CVSS 9.8. Deciding by a token rather than by the program that parses
  it is precisely what `lint:name-inference` exists to catch — committed by a
  security rule.

  Each binary now carries its OWN tokens, because a shared set is the same defect
  one level up:

  |                     | evaluates                       | does not                        |
  | ------------------- | ------------------------------- | ------------------------------- |
  | `php`               | `-r`                            | `-e` — that is `--profile-info` |
  | `deno`              | `eval` (a subcommand)           | `-e` — no such option           |
  | `node` / `bun`      | `-e`, `--eval`, `-p`, `--print` |                                 |
  | `python`            | `-c`                            | `-e`                            |
  | `perl`              | `-e`, `-E`                      |                                 |
  | `ruby`, `osascript` | `-e`                            |                                 |

  Shells are not in the table: a literal `sh`/`bash`/`cmd`/`powershell` command is
  already treated as a shell before flags are consulted.

  The gate only ever suppresses, and only when the command is a **literal** naming
  a binary we can place. `execFileSync(bin, ['-c', name])` keeps the conservative
  union, because an unnameable binary may well be a shell.

  Real-source findings **7 → 5** over 21,394 files. `php -r`, `deno eval`,
  `node -p` and `perl -E` now report where they previously did not.

## 5.0.0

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

## 4.13.1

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

## 4.13.0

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

## 4.12.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [[`485f3ec`](https://github.com/ofri-peretz/eslint/commit/485f3ecdd86a1085eb893ee711322582ca58187f)]:
  - @interlace/eslint-devkit@1.15.0

## 4.11.0

### Minor Changes

- [#546](https://github.com/ofri-peretz/eslint/pull/546) [`bbc9845`](https://github.com/ofri-peretz/eslint/commit/bbc9845f2244732c4163835b87fd62d75557b879) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `detect-non-literal-fs-filename` now reports on reachable taint instead of on
  unproven constancy.

  Adjudicated against an 8-repo corpus, reading the real source at every site:
  **113 findings, 8 of them true — 7% precision.** The other 105 were rollup
  configs, gulpfiles, glob enumerations of a repo's own files, and thin fs
  facades forwarding their own parameter.

  The cause was one line:

  ```js
  // Any non-literal is dangerous
  return !pathNode || !isLiteralString(pathNode);
  ```

  That asks _"can I prove this is constant?"_ and reports whenever it cannot.
  Adding further constant-recognition was measured to reach only ~32% precision,
  because the question is backwards. A path is dangerous when an attacker can
  **steer** it, so that is what is asked now.

  Measured after: **113 → 9**, and the survivors are genuine — `process.env.TWILIO_CA_BUNDLE`,
  `process.argv[2]`, `env.processEnv.XDG_*`.

  **False negatives fixed at the same time**, all found during adjudication:

  - **Destructive methods were missing entirely.** `cp`, `cpSync`, `rm`, `rmSync`,
    `copyFile(Sync)`, `rename(Sync)`, `truncate(Sync)`, `symlink`, `link`,
    `utimes`, `chmod`, `open`, `opendir`. `Shopify/cli` `bin/update-bugsnag.js:36`
    does `fs.cpSync(sourceDirectory, …)` with `sourceDirectory` built from
    `process.argv[2]` — a recursive copy driven by argv, **silent**, while the
    harmless `mkdir` of a temp dir two lines above **reported**. The rule flagged
    the safe thing and missed the dangerous one.
  - **Only `arguments[0]` was ever examined.** `copyFile`, `cp`, `rename`, `link`
    and `symlink` all take a destination too. Now checked via a per-method index
    map.
  - **`fs-extra` and `graceful-fs` were invisible** despite re-exporting the whole
    fs surface under the same names. A test asserting `isFsModule('fs-extra')`
    was `false` had pinned this.

  Two new options: `taintSources` (default `['process']`) and
  `reportUnresolvedPaths` (default `false`, restores the previous contract).

  Request-sourced paths and function parameters are deliberately **not** taint
  roots here — `no-arbitrary-file-access` owns those at `error` and names user
  input as the cause. Listing them in both rebuilds the 25-site double-report the
  two rules were just separated to avoid.

### Patch Changes

- [#546](https://github.com/ofri-peretz/eslint/pull/546) [`bbc9845`](https://github.com/ofri-peretz/eslint/commit/bbc9845f2244732c4163835b87fd62d75557b879) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `detect-non-literal-fs-filename` no longer reports paths that are fixed at
  build time.

  ```js
  const BUILD_DIR = path.resolve(__dirname, 'build');
  fs.readFileSync(`${BUILD_DIR}/package.json`); // was reported
  ```

  The safe-construction check already understood `path.join(__dirname, 'x')` —
  but only when it was the _direct_ argument. One hop through a `const` lost the
  verdict, which is why every rollup config, gulpfile and build script in the
  corpus reported.

  The check now resolves through `const` bindings, template literals, string
  concatenation, `__dirname`/`__filename` and `process.cwd()`, to a depth of 4
  so mutually-referential bindings terminate. `let` is deliberately excluded: it
  can be reassigned between the binding and the call, so proving its initializer
  constant proves nothing about the value actually read.

  Constant does **not** mean harmless — `path.join(__dirname, '../etc/passwd')`
  is fixed at build time and still traversal, and still reports.

  Measured on the 8-repo corpus: **122 findings → 113**. The remainder are paths
  genuinely assembled at runtime (`path.dirname(x)` over a config array, opaque
  helper calls), which this rule cannot clear without real taint analysis.

  The old `isSafePathConstruction` is deleted rather than left alongside: the new
  check subsumes it exactly, and two duplicate implementations of "is this path
  safe" would drift.

- [#546](https://github.com/ofri-peretz/eslint/pull/546) [`bbc9845`](https://github.com/ofri-peretz/eslint/commit/bbc9845f2244732c4163835b87fd62d75557b879) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-arbitrary-file-access` now reports only paths it can attribute to a request,
  instead of duplicating `detect-non-literal-fs-filename`.

  The rule's message is _"File path from user input — path traversal
  vulnerability"_. Its implementation flagged **any** unsanitized identifier, so
  it said that about build scripts and config loaders where no request exists.
  Two problems from one cause:

  - **The message was untrue.** `fs.readFileSync(configPath)` in a rollup config
    has no user input to point at.
  - **It duplicated `detect-non-literal-fs-filename` on 25 corpus sites** — the
    same line reported twice, at `error` and `warn`, for the same reason. A
    reader fixes it once and is told twice.

  The two rules now partition, the same way `no-innerhtml` and its source-specific
  sibling already do: this one reports what it can attribute, the generic one
  reports the rest. Exactly one rule owns a site.

  Attribution means a **function parameter** (untrusted by definition — the callee
  cannot see what a caller passes) or a local traced to `req` / `request` /
  `params` / `query` / `body`.

  Measured on the 8-repo corpus: **32 findings → 3**. Nothing goes undetected —
  `detect-non-literal-fs-filename` still reports every removed case at `warn`.

  Also fixes a false negative found on the way: the direct-member check read only
  the immediate object, so `fs.readFile(req.body.upload.path)` was missed. It now
  walks the whole chain.

- Updated dependencies [[`d86a8d8`](https://github.com/ofri-peretz/eslint/commit/d86a8d8de3e6fa4c404192365a7aa66c9646233d)]:
  - @interlace/eslint-devkit@1.14.0

## 4.10.0

### Minor Changes

- [#531](https://github.com/ofri-peretz/eslint/pull/531) [`d63ce04`](https://github.com/ofri-peretz/eslint/commit/d63ce040c6b6d7ca87cac93c57f249b7a807f127) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-weak-hash-algorithm`: exempt hashes stored under a non-cryptographic name.

  ```ts
  // redis/ioredis lib/Script.ts:15
  this.sha = createHash('sha1').update(lua).digest('hex');
  ```

  SHA-1 _is_ used, so the detection was correct — but this is the EVALSHA script
  identifier the Redis wire protocol mandates. The algorithm is not the
  maintainer's choice, and no attack on SHA-1's collision resistance buys
  anything: the value indexes a script the server already holds. A maintainer
  reading `CWE-327 | CRITICAL` here correctly concludes the tool does not
  understand their code.

  A hash assigned to a name in `nonCryptographicNames` (default `sha`, `etag`,
  `cachekey`, `cachebuster`; matched case-insensitively with `_` and `-`
  stripped) is no longer reported. Measured over the 8-repo corpus: **7 findings
  → 6**, and the ioredis case goes to 0.

  The exemption is deliberately narrow — it is about where the value **lands**,
  not which API produced it. The rule walks out through the
  `.update(…).digest(…)` receiver chain and reads the assignment target. A hash
  that is returned, passed as an argument, compared, or stored under a computed
  key is still reported, so "call it `sha`" cannot become a way to silence the
  rule on a real security control. `nonCryptographicNames: []` disables the
  exemption entirely.

  The message now names the distinction, so a reader in the non-crypto case can
  tell which side they are on.

  Known remaining shape, not covered here: Shopify/cli's
  `packages/theme/src/cli/utilities/asset-checksum.ts` does `return md5(content)`
  from functions named `*Checksum`. The non-cryptographic name is on the
  enclosing function rather than an assignment target, and matching function
  names by substring would exempt `passwordChecksum` too — a worse trade than
  the two findings it removes.

### Patch Changes

- [#531](https://github.com/ofri-peretz/eslint/pull/531) [`d63ce04`](https://github.com/ofri-peretz/eslint/commit/d63ce040c6b6d7ca87cac93c57f249b7a807f127) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-timing-unsafe-compare` no longer reports comparisons against constants.

  Measured over the 8-repo corpus scan: **106 findings → 26**, with the surviving
  26 being genuine timing-unsafe comparisons (`password !== confirmPassword`,
  `hash !== token.claims.at_hash`, `claims.nonce !== nonce`) rather than name
  collisions.

  Three guards, each keyed to evidence rather than to a name:

  - **A constant operand.** `revokedToken === 'access'` (okta/okta-auth-js
    `lib/oidc/dpop.ts:185`) cannot leak a secret — the value being compared
    against is in the source, not in the attacker's head. String literals were
    previously allowed through on the argument that
    `password === 'default_password'` is a real finding; it is, but as CWE-798,
    which `secure-coding/no-hardcoded-credentials` reports. Constant-time
    comparison against a credential printed in the source protects nothing.

  - **Boolean predicate names.** `prevState.isAuthenticated === state.isAuthenticated`
    (`lib/core/AuthStateManager.ts:44`) matched only because `isAuthenticated`
    contains `auth`. Comparing two booleans leaks one bit the caller already holds.

  - **Namespaced constants.** `name === IDX_STEP.SELECT_AUTHENTICATOR_AUTHENTICATE`,
    `authenticatorKey === AUTHENTICATOR_KEY.WEBAUTHN`,
    `err.name === Enums.AUTH_STOP_POLL_INITIATION_ERROR` — 73 of the 88 findings
    left after the first two guards.

    This guard requires **both** halves to carry the convention: a
    namespace-cased object (PascalCase or SCREAMING_SNAKE) _and_ a constant-cased
    property, on a non-computed member. Every one of those 73 findings satisfies
    both, and requiring both is what keeps it from swallowing real secrets:
    `userToken === credentials.API_TOKEN` still reports (`credentials` is an
    ordinary runtime value), as do `secrets[API_TOKEN]` (computed — the property
    name is unknowable) and `process.env.API_TOKEN` in both its dot and
    `process['env']` spellings.

  A _bare_ `API_KEY === expected` still reports. Constant casing alone is not
  evidence — the namespace is.

## 4.9.1

### Patch Changes

- [#500](https://github.com/ofri-peretz/eslint/pull/500) [`40be6ea`](https://github.com/ofri-peretz/eslint/commit/40be6ea87b958a597b870fb006701cf4fd00f7ff) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - lock-file: report once per project, not once per file

  The rule carried `let checked = false` inside `create()`, which reads as a
  once-only guard but is not one — ESLint calls `create()` per file, so the flag
  reset every time. Linting auth0/express-openid-connect produced 135 identical
  findings, at arbitrary lines such as `end-to-end/fixture/jwk.js:34`, for a
  single fact about the repository.

  The report is now keyed on the nearest `package.json`, at module scope so it
  survives across files. A directory with no manifest anywhere above it is not a
  JS project and is no longer reported at all.

- [#496](https://github.com/ofri-peretz/eslint/pull/496) [`4fc9b6a`](https://github.com/ofri-peretz/eslint/commit/4fc9b6abd3d5dbb1f6b21141bbb50a1eb488ddd7) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - detect-suspicious-dependencies: stop reporting real packages as typosquats

  Edit distance alone cannot separate a typosquat from a package that merely has
  a similar name. At distance ≤ 2 the rule reported `preact` (one edit from
  `react`, and a deliberate dependency of okta/okta-signin-widget) and `recast`
  (two edits, the AST library jscodeshift is built on).

  Two changes. The threshold drops to a single edit, and the distance function
  now counts a transposition as one edit (Damerau) rather than two — so `raect`
  and `exprses`, the most common squat shape, are caught rather than lost to the
  tighter threshold. A short allow-list covers real packages that sit one edit
  from a popular name.

  Accusing a legitimate dependency of being an attack costs a great deal more
  than missing one squat, so a name now has to clear both gates before it is
  reported.

- Updated dependencies [[`82aebb4`](https://github.com/ofri-peretz/eslint/commit/82aebb405fb9267c22c3edcf97b74087053bc019)]:
  - @interlace/eslint-devkit@1.13.0

## 4.9.0

### Minor Changes

- [#461](https://github.com/ofri-peretz/eslint/pull/461) [`3dceb7f`](https://github.com/ofri-peretz/eslint/commit/3dceb7f1f090ecc003ce9bac68fc1f2cffcf5ff8) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-self-signed-certs` is now part of the `recommended` preset.

  `rejectUnauthorized: false` accepts any certificate, including a MITM's
  self-signed one, and is the most-cited Node TLS mistake there is. The rule
  already detected it correctly — it simply was not in any preset, so nobody
  running `recommended` had it enabled. ILB-CWE-Corpus scored CWE-295 as a miss
  for that reason alone.

  Measured over the 13-repo wild corpus (~1,900 files of real Express and NestJS
  code) before promoting: **0 findings**. Pure recall, no false-positive cost.
  Ecosystem corpus score moves TP 51 → 52, FN 18 → 17, FP unchanged at 11.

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

- [#417](https://github.com/ofri-peretz/eslint/pull/417) [`658368a`](https://github.com/ofri-peretz/eslint/commit/658368a967cb4daf7c8c4f96fa6a263d9cdc1d8d) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Two more false-positive classes from the whole-ruleset sweep.

  **`no-timing-unsafe-compare`: 108 → 12 findings.** Two causes.

  An _existence check_ is not a secret comparison — `if (token !== undefined)`,
  `hash === null`, `signature.length === 0`. A timing attack needs an
  attacker-supplied operand on the other side; a sentinel leaks nothing.

  And `key` was in the default secret patterns, substring-matched. It hit `key`,
  `firstKey`, `keys`, and every AST walker's `key === 'text'` — 88 findings on this
  repo, none of them secrets. The names that actually denote a secret (`apiKey`,
  `privateKey`, `encryptionKey`, `accessToken`, …) are listed in full and still
  fire; a project that really does compare a bare `key` can add it back via
  `secretPatterns`.

  Word-boundary matching was tried first and dropped: it fixed `firstKey` but
  stopped matching `req.headers.authorization`, trading one false positive for a
  worse false negative.

  **`no-xxe-injection`: 76 → 1 finding.** `parse` was treated as an XML method
  name, so `JSON.parse(fs.readFileSync(file, 'utf-8'))` reported CWE-611. The
  XML-specific names (`parseFromString`, `parseXmlString`, `parseXML`,
  `parseString`) still match on the name alone; a bare `parse` now has to be
  positively identified as XML by its receiver, which drops `JSON.parse`,
  `Date.parse`, `path.parse` and `url.parse`. Allowlist rather than denylist, so a
  future `csv.parse` is silent by default.

  Every class is locked as `valid` cases and verified by reverting the guard.

- Updated dependencies [[`b59e984`](https://github.com/ofri-peretz/eslint/commit/b59e984f8f98dcb59e6bd5d4ef23a75376821d17), [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25), [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211)]:
  - @interlace/eslint-devkit@1.11.0

## 4.8.1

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

## 4.8.0

### Minor Changes

- [#401](https://github.com/ofri-peretz/eslint/pull/401) [`94d8448`](https://github.com/ofri-peretz/eslint/commit/94d84480f3c2633258402ba7627c627a5a1823fc) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `detect-non-literal-fs-filename` now resolves the fs binding instead of matching
  one spelling of it.

  The gate required the receiver be literally the identifier `fs`, so a named
  import from `node:fs/promises`, a renamed default import, a namespace import,
  `fs.promises.*` and a destructured `require` were all silently unchecked — the
  rule's own documentation used `const { readFile } = require('fs')` as its first
  incorrect example, a shape it never reported. All of those are now checked, and
  bindings are resolved across the whole file before any call is judged, so a
  `require` below its call site counts too.

  Detection is strictly wider, so expect more findings. Because of that,
  `detect-non-literal-fs-filename` drops from `error` to `warn` in the
  `recommended` preset: measured on the ecosystem repo the widened rule reports
  854 findings (555 outside test files), and it has no notion of a trust
  boundary — a build script reading its own repo reports identically to a request
  handler reading user input. Set it back to `error` explicitly if you want the
  old severity; it will be reconsidered once the corpus run measures its
  false-positive profile.

### Patch Changes

- Updated dependencies [[`6f5f164`](https://github.com/ofri-peretz/eslint/commit/6f5f164c7461d66f17689039d19fa9d7d84111ef), [`5980f89`](https://github.com/ofri-peretz/eslint/commit/5980f89a65113e43d504ecc72a86d61aa1e522cb), [`81acd9c`](https://github.com/ofri-peretz/eslint/commit/81acd9ca270940529b455fbfa685b842b8cfe982), [`8e238ea`](https://github.com/ofri-peretz/eslint/commit/8e238ea3a7f18aa47c6d02368c6023d8575deca4), [`0cbcc46`](https://github.com/ofri-peretz/eslint/commit/0cbcc46f89258c888de7354cf24b90c316df43b0)]:
  - @interlace/eslint-devkit@1.9.0

## 4.7.3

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

## 4.7.2

### Patch Changes

- [#364](https://github.com/ofri-peretz/eslint/pull/364) [`86baa02`](https://github.com/ofri-peretz/eslint/commit/86baa026485bf93d63f1523d6eb382e0a40cbb3f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add the ecosystem and oxlint marks to the README logo row. Each plugin now
  leads with Interlace -> its ecosystem (node, nestjs, express, react, mongodb,
  postgresql, mysql, sqlite, prisma, drizzle, knex, typeorm, sequelize, lambda,
  vercel, jwt) -> oxlint -> ESLint; the generic quality plugins carry the row
  without an ecosystem mark. README-only change - no rule behaviour is affected.
  The patch bump is what carries the new README onto npm, which only refreshes a
  package README on publish.

## 4.7.1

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

## 4.7.0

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

## 4.6.0

### Minor Changes

- [#305](https://github.com/ofri-peretz/eslint/pull/305) [`8f1c9ef`](https://github.com/ofri-peretz/eslint/commit/8f1c9efbe99c592f8ed5ffca2d1ed8f53408af19) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - New rule `no-unsafe-buffer-alloc` (CWE-908, Use of Uninitialized Resource) —
  closes a measured coverage gap against `security-node/detect-buffer-unsafe-allocation`
  and `@microsoft/eslint-plugin-sdl/no-unsafe-alloc`.

  It reports `Buffer.allocUnsafe()` and `Buffer.allocUnsafeSlow()`, both of which
  return memory that was never zeroed, with a suggestion to swap in
  `Buffer.alloc()`. Neither the existing `no-deprecated-buffer` (deprecated
  `Buffer()` constructor, CWE-676) nor `no-buffer-overread` (read-side CWE-126)
  flagged the allocation itself.

  **The rule is unconditional and does no dataflow** — it does not try to prove
  the buffer is fully overwritten before it is read, so a correct
  `allocUnsafe` + `copy` pair is still reported. The one structural exemption is
  `Buffer.allocUnsafe(n).fill(0)`, a parent-node check rather than variable
  tracking. Because of that false-positive profile it ships as `warn` in
  `recommended` rather than `error` (upstream `security-node` ships its
  equivalent off by default).

### Patch Changes

- [#317](https://github.com/ofri-peretz/eslint/pull/317) [`5a8456b`](https://github.com/ofri-peretz/eslint/commit/5a8456b08ffa567be73a66393758ed17805e2fe4) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-ssrf`: recognise `needle` as an HTTP client, so `needle.get(req.query.url)` reports. The verb-first `needle('get', url)` form is still not covered — the rule only inspects the first argument.

- Updated dependencies [[`09d2951`](https://github.com/ofri-peretz/eslint/commit/09d2951b3ac74efc9ba49b64e9089d66800b16cc)]:
  - @interlace/eslint-devkit@1.4.4

## 4.5.0

### Minor Changes

- [#310](https://github.com/ofri-peretz/eslint/pull/310) [`28d7898`](https://github.com/ofri-peretz/eslint/commit/28d789896b06dd13ac7c50bcb4aaa36fa5e4be29) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add `no-timing-unsafe-compare` to the `recommended` preset, restoring CWE-697
  coverage.

  `secure-coding/no-insecure-comparison` was removed from every `secure-coding`
  preset, with `node-security/no-timing-unsafe-compare` named as the replacement.
  But that rule was not in any `recommended` preset, so the practical result was
  that **no `recommended` preset anywhere covered CWE-697 timing-unsafe
  comparison**, and the migration note pointed users at a rule they would have had
  to enable by hand — which the note did not say.

  It enters at `'warn'` rather than `'error'`, matching the precedent already set
  by `no-deprecated-buffer` in this preset: adopters shouldn't have CI turn red on
  a version bump. Promote to `'error'` on the next major.

  Note the coverage now lives in a different package than before. A project that
  installs only `eslint-plugin-secure-coding` and relied on its presets for this
  check needs `eslint-plugin-node-security` as well.

  A lock test in `src/index.test.ts` fails if the rule leaves `recommended` again,
  since that would silently make the migration note false.

- [#288](https://github.com/ofri-peretz/eslint/pull/288) [`89bea05`](https://github.com/ofri-peretz/eslint/commit/89bea05c6c48f5f1bdbcc3c87b301d967d962051) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Cut false positives in five security rules, measured against a 1,470-file corpus (webpack `lib/`, lodash, eslint-plugin-import `src/`, and two NestJS boilerplates).

  **`secure-coding/no-hardcoded-credentials` — decide on the value, not the key name.** The rule reported any string in a credential-named slot, so `errors: { password: 'incorrectPassword' }` (an i18n error key) was a CVSS 9.8 finding — 5 of its 10 corpus hits. Detection is now driven by the value's shape: entropy, character-class mix, charset, and a "natural word string" test that rejects identifier- and message-shaped values. A credential-shaped name is still consulted, but only to promote an already-secret-shaped value. Corpus: **10 → 7 findings, and all 7 are true positives** — including two the old logic missed, because a 25-character random `key:` is now found by shape rather than by being on a name allowlist.

  **`secure-coding/no-unsafe-deserialization` — `setTimeout` is not a deserializer.** `await new Promise(resolve => setTimeout(resolve, 1000))` was rated CVSS 9.8 CRITICAL. `setTimeout` / `setInterval` now only report in their implied-`eval` form (string first argument), and calls inside a function named `deserialize` / `unserialize` / `fromJSON` / `fromBuffer` — a class implementing a serialization protocol — are exempt. Corpus: **35 → 4**.

  **`secure-coding/no-graphql-injection` — require real GraphQL syntax.** Any template literal containing a nested brace or the word `type` was a CVSS 9.8 GraphQL injection. Operation and schema keywords must now start a line, schema keywords require a body, and a bare selection set must be the entire string. Concatenations are matched on their reassembled static value rather than on their source text. Corpus: **41 → 0**.

  **`node-security/require-secure-deletion` — only sensitive properties.** The rule fired on every `delete obj.prop`. It now reports only a statically known, sensitive property name (`password`, `token`, `apiKey`, `privateKey`, `sessionId`, …), configurable via the new `additionalSensitiveProperties` option, and understands computed access and optional chaining. Corpus: **25 → 1** (a genuine `delete userDto.oldPassword`).

  **`secure-coding/no-insecure-comparison` — removed from `recommended`, `recommended-strict` and `owasp-top-10`.** It is deprecated in favour of `node-security/no-timing-unsafe-compare`, and its loose-equality half re-reports core `eqeqeq` under a CWE-697 banner — 433 corpus findings, all duplicates. No narrowing fixes that, so the honest change is to stop switching it on for people; it remains exported and available via `strict` or explicit opt-in. Its timing-attack half was also narrowed to match secret keywords on identifier **word segments** instead of substrings of the whole expression text, which stops `if (key === "__non_webpack_require__")` (and `monkey`, `keyword`, `machine`, `author`) from being reported: **443 → 221**.

### Patch Changes

- [#294](https://github.com/ofri-peretz/eslint/pull/294) [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Rewrite `description` and `keywords` on every published package for npm search discovery. npm ranks on name, description, and keywords, and the registry only picks up these fields at publish — so this is metadata-only and takes effect for each package on its next release.

  **Descriptions now lead with the search phrase.** Every one starts `ESLint plugin for <the thing you'd search>` instead of a brand-first or category-first framing, and names the concrete vulnerabilities the plugin actually detects. Three were corrected while doing so:

  - `eslint-plugin-import-next` claimed "100x faster no-cycle detection". No 100x measurement exists: `CLAIMS.md` records **3.1x end-to-end** (8x in pure rule execution) on a 5,483-file React codebase, and the highest number in any benchmark result is 54.9x on the synthetic corpus. The description now states the real-codebase figure.
  - `eslint-plugin-secure-coding` claimed SQL injection, XSS and CSRF coverage — none of which are its rules. It now names what it does detect: LDAP, XPath, XXE, GraphQL and template injection, unsafe deserialization, ReDoS, missing authentication, and PII in logs.
  - `eslint-plugin-secure-coding` ("89 rules") and `eslint-plugin-react-a11y` ("37 rules") hard-coded rule counts that had drifted from reality. Counts are generated into `interlace-numbers.json`; hand-typed copies are removed rather than corrected.

  **Keywords now match the vocabulary of the plugins that rank.** `eslint-plugin-security`, `eslint-plugin-jsx-a11y`, `eslint-plugin-n` and `eslint-plugin-import` all carry the `eslint` / `eslintplugin` / `eslint-plugin` trio — six of our packages were missing `eslintplugin`, and every one now carries all three plus `static-analysis`, `linting` and `code-quality`. Security plugins add `sast`, `appsec` and `vulnerability`; `node-security` and `secure-coding` also carry `nodesecurity`, the exact keyword `eslint-plugin-security` ranks on. Each plugin gained the CWE identifiers and attack names for what it detects (`cwe-78` command injection, `cwe-22` path traversal, `cwe-89` SQL injection, `cwe-79` XSS, `cwe-347` JWT algorithm confusion, `cwe-352` CSRF, `cwe-943` NoSQL injection), and `node-security` gained the crypto vocabulary it had been missing entirely despite absorbing the crypto rule set (`crypto`, `cryptography`, `weak-hash`, `md5`, `sha1`, `timing-attack`).

  No rule behavior, exports, or configuration changes.

- [#296](https://github.com/ofri-peretz/eslint/pull/296) [`0c7a208`](https://github.com/ofri-peretz/eslint/commit/0c7a208f568436cc55ac6732641df46e8f44af1f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Cut two false positives confirmed against the benchmark corpus SAFE fixtures.

  **`node-security/no-ssrf`** — the user-input gate only ran when the URL argument
  was a bare identifier, so every other shape reported unconditionally. A Node
  options object built from a helper's own parameters —
  `https.request({ host, path, method: 'GET' })`, from
  `benchmarks/corpus/CWE-444/safe/request-default-parser.js` — was flagged with no
  user data anywhere in the flow.

  The gate now applies to every argument shape and requires evidence: a
  user-input-named identifier standing as the URL, a read off a request object
  (`req` / `request` / `ctx` / `event`), or a template literal or concatenation
  interpolating either. Options-object fields count when they are request-sourced,
  or when a `url` / `href` / `uri` key holds a user-input-named identifier.

  Newly ignored: options objects and interpolations built purely from locals.
  Still reported: `fetch(userUrl)`, `fetch(req.query.url)`,
  `https.request({ host: req.query.host })`, ``fetch(`https://${userHost}/x`)``.

  **`secure-coding/no-hardcoded-credentials`** — `secret: '<your-secret-here>'`
  from `benchmarks/corpus/CWE-798/safe/test-placeholder-values.js` was reported at
  CVSS 9.8. The angle brackets are two character classes, which is all the shape
  gate asks for once the slot is credential-named.

  Self-evident placeholders are now skipped: bracketed template slots (`<…>`,
  `{{…}}`, `${…}`, `[…]`), placeholder words standing as their own token
  (`changeme`, `YOUR_API_KEY`, `example`), and one character repeated
  (`xxxxxxxxxxxx`). Whole-token matching only, so a real secret that merely
  contains such a substring is unaffected.

  The allowlist applies to non-structural findings only — a JWT, an `sk_live_`
  key, or a `postgres://user:pass@host` string still reports whatever words it
  contains. Set the new `allowPlaceholders: false` option to restore the previous
  behaviour.

- Updated dependencies [[`e1cdf83`](https://github.com/ofri-peretz/eslint/commit/e1cdf83e3db761907f0ab06f7fc6c1f1da7513a5), [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358)]:
  - @interlace/eslint-devkit@1.4.3

## 4.4.3

### Patch Changes

- [#269](https://github.com/ofri-peretz/eslint/pull/269) [`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - docs: dual-logo README header (Interlace mark + ESLint mark side by side) and closing Interlace footer — refreshes the README rendered on npmjs.com. No runtime changes.

- Updated dependencies [[`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad)]:
  - @interlace/eslint-devkit@1.4.2

## 4.4.2

### Patch Changes

- [#252](https://github.com/ofri-peretz/eslint/pull/252) [`d67e395`](https://github.com/ofri-peretz/eslint/commit/d67e3953c2748ad36e6aebe0f24b1d04e518b4d0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix Codecov badge showing "unknown" — switch from flag to component URL format

## 4.4.1

### Patch Changes

- [#225](https://github.com/ofri-peretz/eslint/pull/225) [`34ff5a8`](https://github.com/ofri-peretz/eslint/commit/34ff5a8e6f5126c5d1c0a524759e0af2b5476b46) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - CI-only: pin all coverage thresholds at 100% (integration target, merges last).

## 4.4.0

### Minor Changes

- [#190](https://github.com/ofri-peretz/eslint/pull/190) [`6bb476d`](https://github.com/ofri-peretz/eslint/commit/6bb476d232f85da8201b08d0a199c9267c3499e5) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - feat(node-security): add `no-dynamic-algorithm-selection` (CWE-327)

  Disallow dynamic (non-literal) algorithm names in Node.js crypto functions.
  A runtime-selected algorithm argument can allow a downgrade to a broken or
  risky cryptographic algorithm (CWE-327: Use of a Broken or Risky
  Cryptographic Algorithm). AST-structural — flags non-literal algorithm
  arguments to the crypto APIs.

### Patch Changes

- [#215](https://github.com/ofri-peretz/eslint/pull/215) [`f42ea93`](https://github.com/ofri-peretz/eslint/commit/f42ea935555a558627dd61d1b013cd8509943c89) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Align `no-dynamic-algorithm-selection`'s `meta.docs.cvss` (7.4) to the CVSS its
  finding actually emits. The rule's message carries `CWE-327` and sets no
  per-message `cvss`, so it inherits `CWE_MAPPING['CWE-327']` = 7.5 via
  `enrichFromCWE` — docs now match the emitted value. Surfaced by the
  cross-plugin `security-cvss-docs-consistency.lock.test.ts` lock (added in [#213](https://github.com/ofri-peretz/eslint/issues/213)),
  which turned main red when this rule landed concurrently with the CVSS sweep.
  Documentation-metadata only; no emitted finding changes.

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

## 4.3.0

### Minor Changes

- [#148](https://github.com/ofri-peretz/eslint/pull/148) [`82718c2`](https://github.com/ofri-peretz/eslint/commit/82718c282895710d42c36d4679fb24d47f1c35c7) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - feat(node-security): add `no-math-random-crypto` (CWE-338)

  Detects `Math.random()` used in cryptographic contexts (tokens, keys, secrets,
  salts, IVs, session IDs) and steers to `crypto.randomBytes()` / `crypto.randomUUID()`.

  This was the one cryptography rule that the deprecated `eslint-plugin-crypto`
  shipped but had **not** been carried into `node-security` during the 2026-05
  consolidation — so `eslint-plugin-crypto`'s deprecation notice ("node-security
  includes all cryptography rules") was previously inaccurate. It is now true.

  Added to the `recommended` preset as `error`. The detection is return/assignment
  context-aware (matches `crypto`-named variables, properties, and function
  returns) so benign uses like a Fisher-Yates shuffle into a non-crypto variable
  do not false-positive — verified against the fn-fp benchmark (40/40 detection,
  0 false positives with the crypto-free fleet).

### Patch Changes

- [#144](https://github.com/ofri-peretz/eslint/pull/144) [`8843ce7`](https://github.com/ofri-peretz/eslint/commit/8843ce7fbb465caad161b97032467b3a37a49319) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix: ILB-Wild FP reduction + doc examples + doc-test-alignment scanner fixes

  **`no-unlimited-resource-allocation` — FP reduction (430 Edge FPs)**
  - Skip loop-allocation reporting when the first argument is a numeric literal (e.g. `Buffer.alloc(1024)` inside a loop is statically bounded, not a risk)
  - Skip `Array.isArray`, `Array.from`, `Array.of` calls in the `alloc/Array` pattern check (these don't allocate unbounded memory)

  **`no-hardcoded-credentials` — FP reduction (~280 Edge FPs)**
  - Extended test-file skip to cover `.fixture.`, `.mock.`, `__mocks__/`, `/tests/`, `/fixtures/`, `/mocks/` paths
  - Skip string literals that are fallback values in `process.env.X || 'fallback'` expressions — the secret lives in the environment, the string is only a dev-mode default

  **Doc examples — 4 rules now have ❌ Incorrect examples**
  - `lambda-security/no-missing-authorization-check`
  - `lambda-security/no-overly-permissive-iam-policy`
  - `node-security/prefer-native-crypto` (renamed non-standard `### ❌ Third-Party (Flagged)` to `### ❌ Incorrect`)
  - `vercel-ai-security/require-tool-confirmation` (replaced placeholder with a real tested example)

  **`ilb-doc-test-alignment` scanner fixes**
  - Accept both `## ❌` and `### ❌` headings (docs use H3 under an H2 `## Examples` section; was only finding H2)
  - Slice from end-of-line rather than end-of-regex-match (prevents `## ❌ Incorrect Code` from leaving a partial heading in the parsed section)

  Result: `ilb:doc-test-alignment` → 206 ok, 0 doc has no ❌ examples (was 165 missing).

- [#141](https://github.com/ofri-peretz/eslint/pull/141) [`38ab670`](https://github.com/ofri-peretz/eslint/commit/38ab670a0221684f4fd3d5dc3c05ddec7458ca2b) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix: remove false `meta.fixable: 'code'` declarations from 21 rules that had no `fix()` function

  Rules that declared `fixable: 'code'` in their ESLint meta without an actual `fix()` implementation would show the ⚡ auto-fix icon in editors and CI formatters but apply no change when `--fix` was run. This patch removes the misleading declaration from:
  - `browser-security/no-clickjacking`
  - `import-next/first`, `named`, `no-barrel-import`, `no-import-module-exports`, `no-namespace`
  - `node-security/no-buffer-overread`, `no-unsafe-dynamic-require`, `no-zip-slip`
  - `react-features/react-no-inline-functions`
  - `reliability/no-jsdoc-terminator-in-example` (uses `suggest`, not auto-fix; corrected to `hasSuggestions: true` only)
  - `secure-coding/no-directive-injection`, `no-electron-security-issues`, `no-graphql-injection`, `no-improper-sanitization`, `no-improper-type-validation`, `no-ldap-injection`, `no-unchecked-loop-condition`, `no-unlimited-resource-allocation`, `no-weak-password-recovery`, `no-xpath-injection`

- [#186](https://github.com/ofri-peretz/eslint/pull/186) [`edf208d`](https://github.com/ofri-peretz/eslint/commit/edf208d67ac2357312c97d8964fcf6a462e407eb) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Consolidation cleanup — no rule behavior change:
  - **react-features**: the README rules table now lists the 8 `componentApi`
    preset rules. The README generator (`sync-readme-rules.ts`) and the
    `plugin-rule-source-drift` validator now recurse into nested
    `docs/rules/<category>/` subfolders, so every documented rule is advertised
    consistently (previously the nested componentApi docs were silently dropped,
    which an earlier `readme` exception had papered over — that exception is now
    removed in favour of the real fix).
  - **node-security**: remove the orphaned `no-pii-in-logs` rule source — the rule
    was migrated to `eslint-plugin-secure-coding` and is no longer exported here;
    the dead source was still compiling into `dist`.
  - **import-next**: restore the `no-cycle` unit test after [#180](https://github.com/ofri-peretz/eslint/issues/180)'s SCC refactor
    (`computeSCCsFromFile` + `findShortestCyclePath` are now bridged in the mock).

  Also fixes `scripts/ilb-plugin-scope-audit.ts` to stop mis-reading config-preset
  keys (`'recommended-strict': {`) as rules.

- [#148](https://github.com/ofri-peretz/eslint/pull/148) [`82718c2`](https://github.com/ofri-peretz/eslint/commit/82718c282895710d42c36d4679fb24d47f1c35c7) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - feat+fix: ILB-Wild FP reduction + two new quality rules

  **`no-unsafe-deserialization` FP reduction (~112 FPs)**
  - Track `fs.readFileSync('literal')` calls in `literalPathFileVars` — a file read with a
    hardcoded path (bundled config) is not user-controlled input for safe deserializers
    (`JSON.parse`, schema-validating parsers). `eval()` still fires even on literal-path reads.

  **`no-buffer-overread` FP reduction (~129 FPs)**
  - Remove `b` (single-char, too broad) and `chunk` (too common for array chunks) from the
    Buffer alias heuristic — `isBufferType` now only matches `buf` and `bytes` by name,
    reducing false matches on non-Buffer variables.

  **New rule: `modernization/prefer-template-literal`**
  - Flags `"string " + variable` concatenation and suggests the equivalent template literal.
  - Auto-fix produces the correct `` `string ${variable}` `` replacement.
  - Pure string literal chains (`"a" + "b"`) and numeric addition are not flagged.
  - Closes P2 quality FN `prob_string_concat` in the ILB-Arena-Quality bench.

  **New rule: `modularity/no-mutable-exports`**
  - Flags `export let` and `export var` — module exports should be immutable `const`
    bindings so all importers share a stable reference.
  - Auto-fix replaces `let`/`var` with `const`.
  - Closes P2 quality FN `prob_mutable_export` in the ILB-Arena-Quality bench.

- Updated dependencies [[`736a5fe`](https://github.com/ofri-peretz/eslint/commit/736a5fed47e673f6157ea900b29fe2a54e4bc7df)]:
  - @interlace/eslint-devkit@1.4.1

## 4.1.0 — 2026-05-03

### Added

- New rule `no-deprecated-buffer` — flags use of the deprecated `Buffer()` constructor (Node.js security advisory; `Buffer.from`/`Buffer.alloc` should be used instead). Enabled in the `recommended` preset at `warn` to avoid breaking adopters with legacy `Buffer()` calls; will be promoted to `error` in the next major.

### Bug Fixes

- `no-zip-slip`: removed redundant dangerous-destination check from the literal handler. Extraction-call handler already reports `dangerousArchiveDestination`; the literal-side check was producing duplicate errors and (separately) firing on unrelated calls like `fs.readFileSync('/etc/app/config')`.
- `lock-file`, `detect-child-process`: minor refinements (see source diff).

## 4.0.4 — 2026-02-08

### Bug Fixes

- align codecov component IDs with full package names ([2831b968](https://github.com/ofri-peretz/eslint/commit/2831b968))
- resolve all benchmark FN/FP across security rules ([45ffb791](https://github.com/ofri-peretz/eslint/commit/45ffb791))
- **rules:** reduce false positives across security rules ([c192233c](https://github.com/ofri-peretz/eslint/commit/c192233c))

### Documentation

- fix changelog header format across all packages ([c3a15082](https://github.com/ofri-peretz/eslint/commit/c3a15082))

### ❤️ Thank You

- Ofri Peretz

## 4.0.3 — 2026-02-06

### Bug Fixes

- ⚠️ **rules:** reduce false positives across security rules ([af4ca0e7](https://github.com/ofri-peretz/eslint/commit/af4ca0e7))
- align codecov component names and update docs components ([0a59a86c](https://github.com/ofri-peretz/eslint/commit/0a59a86c))

### ⚠️ Breaking Changes

- **rules:** Some previously flagged patterns are now correctly allowed ([af4ca0e7](https://github.com/ofri-peretz/eslint/commit/af4ca0e7))

### ❤️ Thank You

- Ofri Peretz

## 4.0.2 — 2026-02-02

This was a version bump only for eslint-plugin-node-security to align it with other projects, there were no code changes.

### Documentation

- 📘 Launched new documentation site: [eslint.interlace.tools](https://eslint.interlace.tools/)
- 📝 Achieved 100% documentation parity (both .md and .mdx files)

## 4.0.1 — 2026-02-02

This was a version bump only for eslint-plugin-node-security to align it with other projects, there were no code changes.

## 4.0.0 — 2026-02-02

This was a version bump only for eslint-plugin-node-security to align it with other projects, there were no code changes.

## 1.0.0 — 2026-01-26

### Added

- Initial stable release with 31 Node.js security rules
- LLM-optimized error messages with CWE references and OWASP mapping
- 100% test coverage across all rules
- ESLint 8 and ESLint 9 flat config support
- TypeScript type definitions for all rule options

### Rule Categories

#### Cryptography Rules (12)

- `no-sha1-hash` - Disallow SHA-1 for security-sensitive operations (CWE-328)
- `no-weak-hash-algorithm` - Disallow MD5, SHA-1 for cryptographic hashing (CWE-328)
- `no-ecb-mode` - Disallow ECB mode for block ciphers (CWE-327)
- `no-static-iv` - Disallow static initialization vectors (CWE-329)
- `no-insecure-key-derivation` - Require secure key derivation functions (CWE-916)
- `no-insecure-rsa-padding` - Require OAEP padding for RSA (CWE-780)
- `no-self-signed-certs` - Detect disabled TLS certificate validation (CWE-295)
- `no-timing-unsafe-compare` - Require timing-safe comparison for secrets (CWE-208)
- `no-cryptojs` - Prefer native crypto over CryptoJS (CWE-327)
- `no-cryptojs-weak-random` - Disallow CryptoJS weak random (CWE-338)
- `no-deprecated-cipher-method` - Disallow deprecated crypto methods (CWE-327)
- `prefer-native-crypto` - Prefer Node.js native crypto module

#### File System Rules (7)

- `no-path-traversal` - Prevent path traversal attacks (CWE-22)
- `no-unsafe-file-permissions` - Enforce secure file permissions (CWE-732)
- `no-symlink-attacks` - Prevent symlink-based attacks (CWE-59)
- `require-file-validation` - Require file type validation (CWE-434)
- `no-temp-file-exposure` - Prevent temp file security issues (CWE-377)
- `no-hardcoded-paths` - Prevent hardcoded sensitive paths (CWE-426)
- `require-safe-path-join` - Require path.join for path construction (CWE-22)

#### Process & Shell Rules (6)

- `no-child-process-injection` - Prevent command injection (CWE-78)
- `no-shell-exec` - Disallow shell: true in spawn options (CWE-78)
- `no-env-exposure` - Prevent environment variable exposure (CWE-214)
- `require-process-sanitization` - Require input sanitization for process args (CWE-88)
- `no-unsafe-exec` - Disallow exec with dynamic input (CWE-78)
- `no-eval-alternatives` - Disallow Function constructor, vm runInContext (CWE-95)

#### Network Rules (6)

- `require-tls-verification` - Require TLS certificate validation (CWE-295)
- `no-dns-rebinding` - Prevent DNS rebinding attacks (CWE-350)
- `no-ssrf` - Prevent Server-Side Request Forgery (CWE-918)
- `require-https` - Require HTTPS for external requests (CWE-319)
- `no-unsafe-redirect` - Prevent open redirects (CWE-601)
- `require-host-validation` - Require host header validation (CWE-20)

### Presets

- `recommended` - Balanced security for Node.js applications
- `strict` - All rules as errors
- `crypto` - Cryptography-focused subset
- `filesystem` - File system security subset
- `network` - Network security subset

### Features

- Comprehensive detection patterns for Node.js core modules
- Support for popular libraries (fs-extra, glob, rimraf)
- Auto-fix capabilities where safe
- ESLint MCP integration for AI assistants
