# eslint-plugin-modernization

All notable changes to `eslint-plugin-modernization` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 4.5.0

### Minor Changes

- **✨ Feature** — Add 9 rules from the quality gap: `prefer-blob-reading-methods`, `prefer-block-statement-over-iife`, `prefer-boolean-return`, `prefer-classlist-toggle`, `prefer-combined-guards`, `prefer-continue`, `prefer-default-parameters`, `prefer-direct-iteration`, `prefer-await`.

## 4.4.0

### Minor Changes

- **✨ Feature** — Add 10 rules from the quality gap: `prefer-array-flat`, `prefer-array-flat-map`, `prefer-array-from-async`, `prefer-array-from-map`, `prefer-array-from-range`, `prefer-array-index-of`, `prefer-array-iterable-methods`, `prefer-array-last-methods`, `prefer-array-slice`, `prefer-array-some`.

## 4.3.1

### Patch Changes

- **🐛 Fix** — `prefer-event-target` recognises a `createRequire` loader by its binding

  `const load = createRequire(import.meta.url); const { EventEmitter } = load('events')` was reported only when the loader was named `require`.

## 4.3.0

### Minor Changes

- **✨ Feature** — Add 7 rules from the quality gap: `prefer-type-guard`, `prefer-abort-signal-any`, `prefer-abort-signal-timeout`, `prefer-add-event-listener`, `prefer-add-event-listener-options`, `prefer-aggregate-error`, `prefer-array-find`. `no-instanceof-array` now also reports `instanceof` on String, Number, Boolean, BigInt, Symbol and Function.

## 4.2.0

### Minor Changes

- **✨ Feature** — Add nine rules from the unicorn gap: `prefer-string-trim-start-end`, `prefer-date-now`, `prefer-string-slice`, `throw-new-error`, `prefer-bigint-literals`, `prefer-reflect-apply`, `new-for-builtins`, `no-new-array`, `prefer-math-trunc`.

## 4.1.1

### Patch Changes

- **🐛 Fix** — Reflow each rule's `meta.interop` to the repository's formatting. No behavior change.

## 4.1.0

### Minor Changes

- **✨ Feature** — Add ten rules from the quality gap:

  - `conventions/no-useless-re-export`, `require-module-specifiers`, `require-module-attributes`, `custom-error-definition` (in `recommended` at `warn`), and `prefer-export-from`, `no-todo-tag`, `no-fixme-tag` (opt-in).
  - `modernization/no-global-this`, `prefer-promise-shorthand`, `prefer-while` (in `recommended` at `warn`).

## 4.0.6

### Patch Changes

- **🐛 Fix** — `prefer-event-target` skips ambient declarations and test files

  A `.d.ts` file describes an upstream API that the author cannot change, and a spec file builds doubles of Node streams. Both are skipped, and a `import type` / inline `type` specifier of `EventEmitter` no longer counts. A runtime `new EventEmitter()` or `extends EventEmitter` in source still reports.

## 4.0.5

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

## 4.0.4

### Patch Changes

- **🐛 Fix** — Three autofixes no longer write broken code into a file.

  `import-next/no-default-export` stripped `export default` from every declaration it did not otherwise handle, so `export default function () {}`, `export default class {}`, ``export default `x` `` and `export default { a: 1 } satisfies T` became unparseable `export ...` forms. An anonymous function or class is now given a name where it stands, every expression is bound to a name and exported by it, and a declaration with no safe rewrite (an overload signature, a decorated anonymous class) is reported without a fix. The generated name (`defaultExport`, `defaultFunction`, `DefaultClass`) is checked against the module's bindings, the globals it reads and the names it already exports, and gets a numeric suffix on a clash instead of a second declaration.

  `modernization/prefer-at` rewrote `xs[xs.length - 1]` to `xs.at(-1)` on any receiver, including `NodeList` and `HTMLCollection`, which have no `.at()`. It now fixes only a receiver known to support it: with type information, one whose type declares `at` on every union member; without it, a binding the source shows to be an array or a string (a literal, `Array.from`, a `T[]`, `readonly T[]`, `Array<T>` or `string` annotation). Everything else is still reported, without a fix.

  `operability/no-console-log` with the `remove` (and `comment`) strategy deleted side effects in the arguments (`console.log(i++)` lost the `i++`) and, in semicolon-free code, removed the `;` guarding the next line, joining `console.info(0)` to `[1].forEach(...)`. The fix is now withheld when an argument may have side effects (`remove` offers the deletion as a suggestion), and a `;` on a later line than the call is kept.

## 4.0.3

### Patch Changes

- **📚 Docs** — ship an AGENTS.md that tells AI assistants how to enable the plugin and what each preset catches

  Generated from the package's own presets and rules, so it cannot drift. `eslint-plugin-secure-coding`: the README no longer shows `...configs.recommended` spread into an array, which threw "not iterable".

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

## 3.2.1

### Patch Changes

- **🐛 Fix** — rules now decide by code structure, found by the new Quint fidelity models.

  - `no-instanceof-array`: the built-in `Array` by binding. An imported or parameter `Array` is not reported; `x instanceof globalThis.Array` is.
  - `prefer-event-target`: Node's EventEmitter by where the binding comes from. Angular's `EventEmitter`, a local class and a member of a parameter are not reported; the default import, the required module itself, a namespace member with `new` and a quoted require key are. A named import or destructured require is reported once, where it is bound, not again at each `extends`. A `require` that is not Node's loader (a parameter, a local function) is not reported; a `createRequire` loader is.
  - `prefer-at`: the implicit `arguments` object (which has no `.at()`) is not reported; a non-null asserted receiver (`xs![xs!.length - 1]`) is. `checkLastElement: false` now stops the last-element report. A fractional offset (`xs[xs.length - 1.5]`) is not reported, a write through a TS wrapper (`(xs[xs.length - 1]!) = v`) is not reported, and `o['a.b']` no longer matches `o.a.b` as the same receiver.

## 3.2.0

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

## 3.1.9

### Patch Changes

- **🐛 Fix** — `prefer-at` no longer autofixes an optional access or a destructuring target.

  `a?.[a.length - 1]` was rewritten to `a.at(-1)`, which throws a `TypeError`
  where the original yielded `undefined` on a nullish `a`; it is now reported
  without a fix. `[...xs[xs.length - 1]] = a`, `[xs[xs.length - 1] = 0] = a` and
  `({ k: xs[xs.length - 1] } = o)` were rewritten to invalid assignment targets;
  these write positions are no longer reported, like the other write targets.

## 3.1.8

### Patch Changes

- **🐛 Fix** — `prefer-at` no longer autofixes a callee or template tag.

  `new ctors[ctors.length - 1]()` was rewritten to `new ctors.at(-1)()`, which
  parses as `new (ctors.at)(-1)` and throws "ctors.at is not a constructor".
  `obj.fns[obj.fns.length - 1]()` became `obj.fns.at(-1)()`, which calls with
  `this` undefined instead of `obj.fns`; a tagged-template tag had the same
  problem. These positions are still reported, but without a fix.

## 3.1.7

### Patch Changes

- **🐛 Fix** — `prefer-at` reports a receiver that reads a private field

  `this.#rows[this.#rows.length - 1]` was silent while `this.rows[this.rows.length - 1]` was reported and autofixed. A `#name` segment now renders to a receiver path like a public one, and stays distinct from a public field of the same name.

## 3.1.6

### Patch Changes

- **🐛 Fix** — `prefer-template-literal` autofix turned arithmetic into concatenation

  `collectParts` guarded the RIGHT operand of a `+` chain against being a non-string-producing addition, but recursed unconditionally on the LEFT. `+` is left-associative, so a nested `+` on the left is part of the same concatenation chain — but only when that sub-expression is itself string-producing. When it is not, it is arithmetic, and splitting it into two placeholders changes the value.

  Measured with `i=5, w=10, h=20`, under plain `eslint --fix` (`fixable: 'code'`, no suggestion gate, exit 0, no residual report):

  ```
  i + 1 + 'px'      ->  `${i}${1}px`       "6px"      became "51px"
  w + h + ' total'  ->  `${w}${h} total`   "30 total" became "1020 total"
  (i + 1) + 'px'    ->  `${i}${1}px`       "6px"      became "51px"
  i + 1 + ''        ->  `${i}${1}`         "6"        became "51"
  f() + 1 + 'px'    ->  `${f()}${1}px`     "4px"      became "31px"
  o.n + 1 + 'px'    ->  `${o.n}${1}px`     "8px"      became "71px"
  ```

  Explicit parentheses did not help: ESTree discards them, and the left recursion had no guard to consult.

  The left branch now carries the same `isStringExpression` check the right branch already had, so a non-string-producing addition becomes one interpolation — `` `${i + 1}px` `` — which preserves the value for every operand type and needs no type information. This is the shape the rule already produced for `'row ' + (i + 1)`; the sides are now symmetric.

  Reporting is unchanged; only the fix text moves. One visible output change no existing test pinned: `a + b + 'x'` now fixes to `` `${a + b}x` `` rather than `` `${a}${b}x` `` — identical when the operands are strings, correct when they are numbers.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.6`

## 3.1.5

### Patch Changes

- **🐛 Fix** — `prefer-at` handles member-expression receivers

  `c.path[c.path.length - 1]` and `this.rows[this.rows.length - 1]` were invisible
  because the receiver had to be a bare identifier. The two halves are now
  compared by canonical key path, so `c["path"]` and `c.path` match. A receiver
  containing a call or a dynamic computed segment is left alone, since two such
  reads cannot be shown to name one object.

## 3.1.4

### Patch Changes

- **🐛 Fix** — `prefer-at` no longer autofixes the two rewrites that are not equivalent. `array[-1]` is a plain property read that always yields `undefined`, while `array.at(-1)` yields the last element, so `--fix` turned dead code into live code; and the rule never establishes that the object is an array, so on a `Record<number, string>` holding a `-1` key, or on `arguments`, the same rewrite replaced working code with a `TypeError`. `array[array.length - n]` with a variable `n` diverges too: at `n === 0` the source reads past the end while `.at(-0)` reads the FIRST element. Both cases still report; only the unattended edit is gone. The `array.length - <positive literal>` fix is unchanged.
- **🐛 Fix** — `prefer-template-literal` no longer destroys a parenthesised addition while rewriting a concat chain. `+` is left-associative, so a nested `+` on the left is the same chain and flattens, but one on the right is its own expression — `"row " + (i + 1)` was rewritten to `` `row ${i}${1}` ``, printing "row 01" where the source printed "row 1", and `"sum: " + (a + b)` lost the sum entirely. Arithmetic that is not itself string-producing now reaches the template as a single placeholder.

## 3.1.3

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

## 3.1.2

### Patch Changes

- **🐛 Fix** — modernization gates read a subscripted member

  Gates compared `property.name` before asking what the property was, so
  `o['k']` — the notation minifiers emit — did not reach them.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.0`

## 3.1.1

### Patch Changes

- **🐛 Fix** — Add an install-size badge to the README prelude, linking to each package's packagephobia page. npm renders the README from the last publish, so a badge only appears on npmjs.com after a release.

  Install size rather than bundle size: bundlephobia measures a browser bundle,
  and nobody bundles an ESLint plugin into one, so the number would describe no
  real cost. It was also returning `429` for every package, `react` included.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.2`

## 3.1.0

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

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.0`

## 3.0.0

### Major Changes

- **💥 Breaking** — `prefer-event-target` is no longer autofixable — its fix broke the program

  The fixers rewrote the **binding name and nothing else**:
  `import { EventEmitter } from 'events'` became
  `import { EventTarget } from 'events'`, and the `require` form the same.

  Two things were wrong with that. `events` exports no `EventTarget` — it is a
  global in Node 15+ — so the rewritten import resolved to `undefined`. And the
  fix never touched the use site, leaving `class Bus extends EventEmitter` bound
  to a name that was no longer imported. Running `--fix` over working code
  produced a file that cannot run:

  ```js
  import { EventTarget } from 'events'; // undefined
  export class Bus extends EventEmitter {} // unbound identifier
  ```

  `EventEmitter` → `EventTarget` is a semantic migration — `.on()`/`.emit()`
  against `.addEventListener()`/`.dispatchEvent()`, different error semantics,
  and a breaking change for any exported class. No mechanical rewrite is
  correct, so the rule now reports and leaves the decision to you.

  **Reporting is unchanged.** This removes a fix that damaged source; it does not
  weaken detection. Marked major because `--fix` behaviour changes for anyone who
  had it enabled.

  ## Migration

  Nothing to change in your config — the rule id, severity and messages are the
  same. What changes is that `eslint --fix` no longer edits these sites.

  If a previous `--fix` run already rewrote your imports, the damage looks like
  this and needs reverting by hand:

  ```js
  // Broken by the old fixer — `events` has no EventTarget export
  import { EventTarget } from 'events';
  export class Bus extends EventEmitter {}

  // Correct: either keep EventEmitter…
  import { EventEmitter } from 'events';
  export class Bus extends EventEmitter {}

  // …or migrate deliberately, using the global EventTarget and its API
  export class Bus extends EventTarget {}
  ```

  Search for `from "events"` / `require("events")` alongside a named
  `EventTarget` import — that combination is always wrong and only the old fixer
  produced it.

### Patch Changes

- **🐛 Fix** — `prefer-at` no longer suggests `.at()` where the element is being written

  `.at()` returns a value, not a reference, so `arr.at(-1) = 5` is a syntax
  error — as are the compound assignment, `++`/`--` and `delete` forms. The rule
  reported on all of them, which is worse than noise: the fix it suggested did
  not compile.

  Found by a census of the rule's findings on the pinned corpus. One line in
  Shopify's CLI produced two findings —
  `durationStack[durationStack.length - 1] = (durationStack[...] ?? 0) + d` — one
  for the read and one for the assignment target. The read is correct; the target
  never was.

  Reads are unaffected.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.3`

## 2.2.0

### Minor Changes

- **✨ Feature** — Three rules no longer report inside generated files: `conventions/no-magic-numbers`, `conventions/no-commented-code` and `modernization/prefer-template-literal`. ([#691](https://github.com/ofri-peretz/eslint/pull/691))

  Each one's remedy is unavailable in a file a generator owns. "Name this
  constant", "delete this commented-out code" and "use a template literal" all
  mean _edit this file_ — and the next codegen run overwrites the edit. The
  finding is correct and unactionable, which is the definition of an effective
  false positive.

  `no-magic-numbers` alone is the largest single source of findings on the pinned
  corpus at 1421, and the project's triage already recorded it as "correct in
  contract, and a taste rule by nature".

  This is not a blanket exemption for generated code. A rule whose finding
  describes what SHIPS — a hardcoded secret, a debug endpoint — still reports
  there, because the artifact reaches production and the fix belongs in the
  generator. The test is whether the finding can be acted on where it is raised.

  Detection keys on the file's own `@generated` / `Code generated by …` banner,
  not on a path convention.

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

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.2`

## 2.1.8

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

- Updated dependencies [[`b59e984`](https://github.com/ofri-peretz/eslint/commit/b59e984f8f98dcb59e6bd5d4ef23a75376821d17), [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25), [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211)]:
  - @interlace/eslint-devkit@1.11.0

## 2.1.7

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

## 2.1.6

### Patch Changes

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

## 2.1.5

### Patch Changes

- [#364](https://github.com/ofri-peretz/eslint/pull/364) [`86baa02`](https://github.com/ofri-peretz/eslint/commit/86baa026485bf93d63f1523d6eb382e0a40cbb3f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add the ecosystem and oxlint marks to the README logo row. Each plugin now
  leads with Interlace -> its ecosystem (node, nestjs, express, react, mongodb,
  postgresql, mysql, sqlite, prisma, drizzle, knex, typeorm, sequelize, lambda,
  vercel, jwt) -> oxlint -> ESLint; the generic quality plugins carry the row
  without an ecosystem mark. README-only change - no rule behaviour is affected.
  The patch bump is what carries the new README onto npm, which only refreshes a
  package README on publish.

## 2.1.4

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

## 2.1.3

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

## 2.1.2

### Patch Changes

- [#269](https://github.com/ofri-peretz/eslint/pull/269) [`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - docs: dual-logo README header (Interlace mark + ESLint mark side by side) and closing Interlace footer — refreshes the README rendered on npmjs.com. No runtime changes.

- Updated dependencies [[`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad)]:
  - @interlace/eslint-devkit@1.4.2

## 2.1.1

### Patch Changes

- [#252](https://github.com/ofri-peretz/eslint/pull/252) [`d67e395`](https://github.com/ofri-peretz/eslint/commit/d67e3953c2748ad36e6aebe0f24b1d04e518b4d0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix Codecov badge showing "unknown" — switch from flag to component URL format

## 2.1.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [[`736a5fe`](https://github.com/ofri-peretz/eslint/commit/736a5fed47e673f6157ea900b29fe2a54e4bc7df)]:
  - @interlace/eslint-devkit@1.4.1

### Bug Fixes

- align codecov component IDs with full package names ([2831b968](https://github.com/ofri-peretz/eslint/commit/2831b968))

### Documentation

- fix changelog header format across all packages ([c3a15082](https://github.com/ofri-peretz/eslint/commit/c3a15082))

### ❤️ Thank You

- Ofri Peretz

## 2.0.4 — 2026-02-08

## 2.0.3 — 2026-02-06

### Bug Fixes

- align codecov component names and update docs components ([0a59a86c](https://github.com/ofri-peretz/eslint/commit/0a59a86c))

### ❤️ Thank You

- Ofri Peretz

## 2.0.2 — 2026-02-02

This was a version bump only for eslint-plugin-modernization to align it with other projects, there were no code changes.

### Documentation

- 📘 Launched new documentation site: [eslint.interlace.tools](https://eslint.interlace.tools/)
- 📝 Achieved 100% documentation parity (both .md and .mdx files)

## 2.0.1 — 2026-02-02

This was a version bump only for eslint-plugin-modernization to align it with other projects, there were no code changes.

## 2.0.0 — 2026-02-02

This was a version bump only for eslint-plugin-modernization to align it with other projects, there were no code changes.

## 1.0.0 — 2026-01-26

### Added

- Initial stable release with 3 modernization rules
- LLM-optimized error messages for AI-assisted development
- 100% test coverage across all rules
- ESLint 9 flat config support
- TypeScript type definitions for all rule options

### Rules

| Rule                  | Description                                              | 💼  | ⚠️  |
| :-------------------- | :------------------------------------------------------- | :-: | :-: |
| `no-instanceof-array` | Prefer `Array.isArray()` over `instanceof Array`         | 💼  |     |
| `prefer-at`           | Prefer `Array.at()` for negative index access (ES2022+)  | 💼  | ⚠️  |
| `prefer-event-target` | Prefer `EventTarget` over `EventEmitter` in browser code | 💼  | ⚠️  |

### Presets

- `recommended` - Balanced modernization for most projects
- `strict` - All rules as errors for aggressive modernization

### Why These Rules?

#### `no-instanceof-array`

`instanceof Array` fails across different realms (iframes, workers). `Array.isArray()` is the correct, reliable check.

#### `prefer-at`

`Array.at()` provides cleaner negative index access and is part of ES2022. This rule helps migrate legacy `arr[arr.length - 1]` patterns.

#### `prefer-event-target`

`EventTarget` is the native browser API and doesn't require Node.js polyfills like `EventEmitter`. This rule helps migrate browser code to use native APIs.

### Migration Path

These rules are designed for incremental adoption:

1. Start with `recommended` preset (warnings)
2. Fix violations as warnings appear
3. Graduate to `strict` preset when ready
