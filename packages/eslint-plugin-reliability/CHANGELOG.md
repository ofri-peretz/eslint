# eslint-plugin-reliability

All notable changes to `eslint-plugin-reliability` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 5.17.0

### Minor Changes

- **🐛 Fix** — `no-unhandled-promise` reports a promise in a `try` block that cannot catch it, matching eslint-plugin-sonarjs `no-try-promise`.
- **✨ Feature** — 10 rules matching eslint-plugin-unicorn (`no-array-sort-for-min-max`, `no-array-splice`, `no-async-iterator-callback`, `no-blob-to-file`, `no-break-in-nested-loop`, `no-canvas-to-image`, `no-collection-bracket-access`, `no-computed-property-existence-check`, `no-conflicting-constraints`, `no-declarations-before-early-exit`).
- **✨ Feature** — 9 rules matching eslint-plugin-unicorn (`no-error-property-assignment`, `no-exports-in-scripts`, `no-for-loop`, `no-global-object-property-assignment`, `no-immediate-mutation`, `no-incomplete-accessor-override`, `no-incorrect-query-selector`, `no-incorrect-template-string-interpolation`, `no-invalid-argument-count`).
- **✨ Feature** — 10 rules matching eslint-plugin-unicorn (`no-invalid-boolean-attribute-value`, `no-invalid-dom-token`, `no-invalid-fetch-options`, `no-invalid-file-input-accept`, `no-invalid-intl-options`, `no-invalid-property-descriptor`, `no-invalid-response-options`, `no-invalid-style-set-property`, `no-invalid-temporal-arithmetic`, `no-invalid-url-protocol-comparison`).

## 5.16.0

### Minor Changes

- **✨ Feature** — six rules matching eslint-plugin-sonarjs (`no-float-equality`, `no-redundant-truthiness-check`, `no-hardcoded-ip-address`, `no-node-modules-path-import`, `no-stateful-global-regex`, and `no-redundant-type-alias`, which is not in the recommended preset).

## 5.15.0

### Minor Changes

- **✨ Feature** — wave 3, five rules covering the defect cases of eleven eslint-plugin-unicorn array and class rules: `no-accessor-recursion`, `no-array-concat-in-loop`, `no-ignored-array-this-argument`, `no-array-callback-extra-params` and `no-shared-array-mutation`.

## 5.14.0

### Minor Changes

- **✨ Feature** — replaceable callback names

  `no-callback-in-promise` and `prefer-await-to-callbacks` take `callbackNames`, and `prefer-await-to-callbacks` also takes `errorNames`. `no-callback-in-promise` takes `middlewareNextNames` for the names allowed in `.catch(next)`. Each replaces the default list; the defaults are unchanged.

## 5.13.9

### Patch Changes

- **🐛 Fix** — Six rules stop reporting code that was correct:

  - `no-overwritten-element` and `no-identical-operands` tell `this.#q` apart from `this.q`.
  - `require-join-separator` skips a trimmed comma split that is joined back, and a result that only a `\b` regex reads.
  - `no-impossible-length-comparison` skips a `length: number` field of a record type declared in the file.
  - `no-shared-fill-reference` skips `ctx.fill(path)`, a `getContext('2d')` receiver and a static `fill` on a class declared in the file.
  - `require-to-fixed-digits` skips values the imports prove are big.js, bignumber.js or decimal.js numbers.
  - `no-identical-operands` allows `it && it.Math === Math && it` where the value is used.

## 5.13.8

### Patch Changes

- **🐛 Fix** — stop four rules reporting correct code found in repo scans

  `no-identical-operands` no longer reports the NaN test through a type cast. `no-all-identical-branches` no longer reports a ternary that forwards a union-typed parameter to an overloaded call. `no-shared-fill-reference` no longer reports svg.js `fill({ color })`. `no-equality-loop-exit` no longer reports a step of 1 or -1 picked by comparing the loop's start with its bound. Now missed: a forwarding-shaped ternary whose branches were meant to differ, an object filled into an array reached through an svg.js value, and such a loop whose ends are not a whole number apart.

## 5.13.7

### Patch Changes

- **🐛 Fix** — Fix false positives. `no-identical-operands` no longer reports the NaN test `+a !== +a`. `no-mismatched-loop-counter` no longer reports `j = i++` and `i = ++j` updates. `no-shared-fill-reference` no longer reports `fill` on a `Buffer`, a typed array built in place or an object literal, or an array passed to an imported `fill` such as prettier's `builders.fill(parts)`. `require-stream-error-handler` no longer reports a `new PassThrough()` that is ended once and only piped.

## 5.13.6

### Patch Changes

- **🐛 Fix** — Fix two false positives. `no-overwritten-element` no longer reports two different values written to a setter that acts on each (`el.style.display`, `location.hash`, and a canvas `fillStyle`/`strokeStyle` fallback). `no-always-zero-arithmetic` no longer reports `0 * k` when the same block also has `n * k`.
- **🐛 Fix** — Fix two false positives. `no-extra-arguments` no longer reports calls to an empty function with no parameters (`const DEBUG = () => {}`), matching `sonarjs/no-extra-arguments`. `no-loop-counter-reassignment` resolves counters through scope, so an inner loop that declares its own `i` no longer counts as writing the outer one.

## 5.13.5

### Patch Changes

- **🐛 Fix** — - `no-callback-in-promise` skips test files by default (`ignoreTestFiles: false` restores the old behaviour). - `no-missing-null-checks` no longer reports the first `pop()` / `shift()` of a `split()` on a non-empty string.

## 5.13.4

### Patch Changes

- **🐛 Fix** — Fewer false positives found on 15 real repos: no-commented-code skips prose that opens with if/return/a call, no-nested-then sees later chain links and intermediate-function locals, identical-functions skips subclass constructors, no-misleading-unbraced-body skips minified code.

## 5.13.3

### Patch Changes

- **🐛 Fix** — Fewer false positives from outside-repo scans. `no-overwritten-element` skips a reset to an empty value that is refilled next (`scope.items = []; scope.items = load()`). `no-loop-counter-reassignment` allows a skip-ahead to a scan result the loop body declared (`const end = scan(s, i); i = end`). `valid-promise-method-args` allows the trailing string label RSVP-style `.then`, `.catch` and `.finally` accept. `no-all-identical-branches` skips a conditional whose branches carry a comment explaining why they match.

## 5.13.2

### Patch Changes

- **🐛 Fix** — `no-unhandled-promise` no longer reports `void promise()`, and `no-callback-in-promise` allows `.catch(next)` when `next` is a parameter of the enclosing function.

  To report `void` calls again, set `{ ignoreVoidExpressions: false }` on `no-unhandled-promise`.

## 5.13.1

### Patch Changes

- **🐛 Fix** — `no-missing-null-checks` skips `specs/` directories and `*_spec.*` files; `no-transposed-assignment-operator` no longer reports a declarator whose unary operand is glued to `=` (`=-(a)`, `=-z`, `=!ready`). The spaced `let total =- 5` is still reported.

## 5.13.0

### Minor Changes

- **✨ Feature** — three rules matching eslint-plugin-sonarjs (`no-future-reserved-word`, `consistent-new-call`, `no-duplicate-type-constituent`), and wider `no-unhandled-promise` (promise-returning functions, `.finally` chains) and `no-missing-null-checks` (reads after a test that proves the value nullish).

### Patch Changes

- **🐛 Fix** — `no-impossible-length-comparison` reports `.size` only on a Map or Set, and skips comparisons guarded by a `typeof x === 'number'` or `Number.isInteger` check

## 5.12.2

### Patch Changes

- **🐛 Fix** — `no-always-zero-arithmetic` no longer reports `x * 0 === 0` used as a finite-number check. `no-array-push-result` no longer reports a push returned from a forEach-style callback or compared against a length.

## 5.12.1

### Patch Changes

- **🐛 Fix** — Reflow each rule's `meta.interop` to the repository's formatting. No behavior change.

## 5.12.0

### Minor Changes

- **✨ Feature** — three promise rules now report what eslint-plugin-promise reports, so each may report more on upgrade (see each rule's "Behaviour" section). `no-double-promise-settle` follows every path through the executor (branches, loops, `switch`, `try`/`catch`/`finally`, nested callbacks) and passes all 31 of `no-multiple-resolved`'s cases. `no-redundant-promise-wrap` also reports `Promise.resolve`/`Promise.reject` returned from `.then(ok, err)` and `.catch` handlers: 51/51 of `no-return-wrap`. `no-unhandled-promise` treats `p["catch"](h)` as `.catch`, ignores Cypress `cy` chains and reports an empty `.then` rejection handler: 31/43 of `catch-or-return`, the rest deliberate (a two-argument `.then` counts as handled).

## 5.11.0

### Minor Changes

- **✨ Feature** — thirteen promise rules matching eslint-plugin-promise. In `recommended`: `require-then-return` (always-return), `no-nested-then` (no-nesting), `no-callback-in-promise`, `no-promise-in-callback`, `no-finally-callback-return` (no-return-in-finally), `promise-executor-param-names` (param-names) and `valid-promise-method-args` (valid-params) as warnings, and `no-new-promise-static` (no-new-statics) as an error. Exported but off by default: `no-new-promise` (avoid-new), `no-nonstandard-promise-method` (spec-only), `prefer-await-to-callbacks`, `prefer-await-to-then` and `prefer-catch`.

## 5.10.1

### Patch Changes

- **🐛 Fix** — `no-identical-operands` skips the `v - v !== 0` NaN/Infinity idiom, and `no-toctou-vulnerability` no longer reports a `stat` result tested only for truthiness before a read (an existence check, as in liquidjs `bin/liquid.js`). A called `isFile()` or a read of a Stats field such as `size` still reports.

## 5.10.0

### Minor Changes

- **✨ Feature** — eight array, promise and operator rules from unicorn, in `recommended` as warnings. `no-accidental-bitwise-operator` (`obj & obj.prop`), `no-array-push-result` (`return list.push(x)`), `no-async-finally-callback` (`p.finally(async () => ...)`), `require-join-separator` (`list.join()`), `no-confusing-array-splice` (`arr.splice(i, 1, x)`), `no-confusing-array-with` (`arr.with(-1, x)`), `no-combinable-comparison` (`a === b || a < b`) and `require-to-fixed-digits` (`n.toFixed()`). They match unicorn/no-accidental-bitwise-operator, no-return-array-push, no-async-promise-finally, require-array-join-separator, no-confusing-array-splice, no-confusing-array-with, no-double-comparison and require-number-to-fixed-digits-argument.

## 5.9.0

### Minor Changes

- **✨ Feature** — `no-unclosed-spawn-log-fd` reports a log fd from `fs.openSync` handed to a child in `stdio` and never closed in the parent (CWE-775). Seen in Chorus-AIDLC/Chorus#658 and alchaincyf/huashu-chrome#24. Not in `recommended` until a corpus run measures its precision.

## 5.8.0

### Minor Changes

- **✨ Feature** — five call and promise rules from sonarjs and unicorn, in `recommended` as warnings. `no-literal-call` (`5()`), `no-void-result-use` (`const x = save()` where `save` never returns), `no-extra-arguments` (`add(1, 2, 3)` against `add(a, b)`), `no-impossible-char-comparison` (`s[0] === 'ab'`) and `no-double-promise-settle` (`resolve()` after `reject()` on a fall-through path). They match sonarjs/no-literal-call, no-use-of-empty-return-value and no-extra-arguments, and unicorn/no-invalid-character-comparison and no-multiple-promise-resolver-calls.

## 5.7.3

### Patch Changes

- **🐛 Fix** — `no-equality-loop-exit` now reports a loop whose counter sits on the right of the exit test, as in `for (let i = 0; n !== i; i += 3)`.

## 5.7.2

### Patch Changes

- **🐛 Fix** — `no-duplicate-branch-body` no longer reports an `else if` whose body matches a branch that is not directly above it. The conditions in between can guard it (`else if (!d)` before `else if (s.key > d.key)`), so merging them reorders the checks.

## 5.7.1

### Patch Changes

- **🐛 Fix** — two false positives from an outside-repo scan. `no-identical-operands` no longer reports `x === x` / `x == x` on a plain identifier (the NaN idiom, like `x !== x` already). `no-negated-equality-operand` no longer reports `!a === !b` / `!a !== !b`, the boolean XOR idiom.

## 5.7.0

### Minor Changes

- **✨ Feature** — five loop and collection rules from unicorn and sonarjs, in `recommended` as warnings. `no-loop-counter-reassignment` (`i = 0` inside the loop that steps `i`), `no-equality-loop-exit` (`for (…; i != n; i += 2)`), `no-boolean-sort-comparator` (`items.sort((a, b) => a > b)`), `no-shared-fill-reference` (`Array(3).fill({})`) and `no-duplicate-set-entry` (`new Set([1, 1])`). They match sonarjs/updated-loop-counter and no-equals-in-for-termination, and unicorn/no-boolean-sort-comparator, no-array-fill-with-reference-type and no-duplicate-set-values.

  Graded on the incumbents' own tests: 41/41, no upstream tests, 164/183, 106/126, 40/40. The sort and fill misses need type flow we do not do (JSDoc types, imported and generic types, `interface extends Array`, `array[method]`). `no-always-zero-arithmetic` now says the result can also be -0 or NaN.

## 5.6.0

### Minor Changes

- **✨ Feature** — five operator rules from unicorn, in `recommended` as warnings. `no-xor-as-power` (`2 ^ 8` meant as `2 ** 8`), `no-negated-equality-operand` (`!a === b`), `no-repeated-compound-target` (`a += a + b`), `no-always-zero-arithmetic` (`x * 0`, `x & 0`, `0 / x`) and `no-impossible-length-comparison` (`items.length < 0`). They match unicorn/no-xor-as-exponentiation, no-negation-in-equality-check, no-misrefactored-assignment, no-constant-zero-expression and no-impossible-length-comparison.

  Graded on unicorn's own tests: 34/34, 32/34, 79/79, 52/52, 76/77. The two `no-negated-equality-operand` misses are `(!x) === y`, left unreported on purpose (the parentheses mean a boolean compare). The `no-impossible-length-comparison` one is `array["length"] < 0`, which unicorn skips and we report: it is the same impossible compare.

## 5.5.1

### Patch Changes

- **🐛 Fix** — four rules no longer flag correct idioms. `no-identical-operands` skips `x & x` / `x | x` (int32 coercion) and a chain operand re-read after a call, assignment, await or yield; `no-mismatched-loop-counter` skips loops whose body changes a tested name; `no-empty-collection-read` skips `export const` collections; `no-overwritten-element` skips consecutive `this.x` writes (setters).

## 5.5.0

### Minor Changes

- **✨ Feature** — three rules from sonarjs, in `recommended` as warnings. `no-write-only-collection` (a local array, Map or Set that is only filled), `no-empty-collection-read` (a read of a collection that is never filled) and `no-mismatched-loop-counter` (a `for` test and update that share no variable). They match sonarjs/no-unused-collection, no-empty-collection and misplaced-loop-counter, and pass all 17, 33 and 3 of those rules' own valid and invalid cases.

## 5.4.0

### Minor Changes

- **✨ Feature** — five rules for promise combinators, listener removal and nesting. In reliability's `recommended` as errors: `no-await-in-promise-combinator` (`Promise.all([await a, b])` runs the awaited one first, not in parallel), `no-single-promise-combinator` (`Promise.all([p])` wraps one promise for nothing) and `no-inline-listener-removal` (`removeEventListener('x', () => …)` removes nothing). In maintainability's `recommended` as warnings: `no-redundant-promise-wrap` (`return Promise.resolve(x)` inside an async function) and `prefer-merged-if` (an `if` whose only statement is another `if`). They match unicorn/no-await-in-promise-methods, no-single-promise-in-promise-methods, no-invalid-remove-event-listener and no-useless-promise-resolve-reject, and sonarjs/no-collapsible-if.

  no-then-property also reports `export * as then from '...'`, a namespace re-export that makes the module thenable.

## 5.3.0

### Minor Changes

- **✨ Feature** — five rules for copy-paste slips and accidental thenables, all in `recommended`: `no-all-identical-branches` (every branch of an if/else, switch or ternary runs the same code), `no-duplicate-branch-body` (two branches share one multi-statement body), `no-overwritten-element` (`a[i] = x; a[i] = y;`), `no-label-in-switch` (`case 1: … two: …`, a dropped `case`) and `no-then-property` (an object, class or module defining `then`). They match sonarjs/no-all-duplicated-branches, no-duplicated-branches, no-element-overwrite and no-case-label-in-switch, and unicorn/no-duplicate-if-branches and no-thenable.

  The new rules found three copy-paste branches in our own source, now merged with no behaviour change: the consent check in browser-security `no-tracking-without-consent`, a ternary whose three arms read the same body in react-features `no-unnecessary-rerenders`, and a duplicated push in the secure-coding regex parser.

## 5.2.0

### Minor Changes

- **✨ Feature** — five rules for one-character slips that still parse, all in `recommended`: `no-identical-operands` (`a.x === a.x`, `a && a`), `no-combined-case-values` (`case a, b:`), `no-transposed-assignment-operator` (`x =+ y`), `no-overwritten-increment` (`x = x++`) and `no-unthrown-error` (`new FooError()` never thrown). They match sonarjs/no-identical-expressions, comma-or-logical-or-case, non-existent-operator, no-useless-increment and no-unthrown-error, and unicorn/no-duplicate-logical-operands.

## 5.1.1

### Patch Changes

- **🐛 Fix** — `no-unhandled-promise`: a promise passed as the sole argument to the first parameter of an enclosing `new Promise((resolve) => …)` executor is not reported. `resolve(p)` adopts `p`, so its rejection settles the outer promise, whose handling is that site's report. `reject(p)`, any other call, a second-parameter or shadowed `resolve`, `resolve` outside an executor and a non-`Promise` constructor still report.
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.3.0`

## 5.1.0

### Minor Changes

- **✨ Feature** — new rule no-unbounded-cause-recursion (CWE-674). Reports a function that calls itself on `error.cause`, or maps itself over `error.errors`, with no visited set and no depth bound, so a cyclic cause throws RangeError. Not in `recommended`.

## 5.0.9

### Patch Changes

- **🐛 Fix** — no-silent-errors accepts a two-word reason in an empty catch

  With `allowWithComment`, a comment inside an empty catch counted as an explanation only when it matched one of the keywords or ran to three words of prose. `// pre-init — skip` was reported, because the dash is not a word, while a bare `// ignore` passed on the keyword list. Two words that do not open with a placeholder (`todo`, `handle`, `empty`, `nothing`, ...) now count. A single non-keyword word (`// skip`) and a placeholder (`/* handle later */`) still report. The same rule in `eslint-plugin-maintainability` gets the same change. Fixes #1554.

- **🐛 Fix** — `no-unhandled-promise` no longer reports a call to an in-file `async` function whose whole body is a `try`/`catch` that cannot rethrow

  Such a promise cannot reject, so `sendEmail(...)` (found in parse-server's `UserController.js`) is not a floating rejection. A `try`/`finally` with no `catch`, a rethrowing `catch` and code before the `try` are still reported.

- **📚 Docs** — rule descriptions no longer end mid-sentence (no-unhandled-promise, require-max-steps)
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.2.0`

## 5.0.8

### Patch Changes

- **🐛 Fix** — AGENTS.md lists the rules in no preset by name on one line (README.md describes each), so the file an agent loads stays inside its guidance budget.

## 5.0.7

### Patch Changes

- **🐛 Fix** — Fix three false positives from the issue backlog.

  - `no-hardcoded-credentials`: an ambiguous "common password" keyword match
    (e.g. the string `'password'`) now needs the enclosing slot's own category
    to actually say "password" (or an unclassified-but-credential-ish name),
    not merely to end in some unrelated credential word — a route-name list
    like `SENSITIVE_ROUTE_TOKENS` no longer reports the word `'password'` as a
    credential (#1557).
  - `no-missing-null-checks`: a `const` already narrowed truthy by a ternary
    stays narrowed inside a nested callback declared in the narrowed arm — the
    binding can never be reassigned before the callback runs. A `let` or a
    parameter gives no such guarantee and still reports (#1564).
  - `no-extraneous-dependencies`: a tsconfig `@/` path alias
    (`"paths": { "@/*": ["./src/*"] }`, the create-next-app / shadcn
    convention) is never a scoped package — npm scopes need at least one
    character after `@` — so it is no longer reported as missing when an
    unmodelled resolver is configured (#1551).

## 5.0.6

### Patch Changes

- **🐛 Fix** — stop reporting re-thrown errors, destructured await loops and test-file fetches

  `no-missing-error-context` accepts `throw res.error` / `throw this.reason`. `no-await-in-loop` follows a destructured awaited result into the loop exit (`const { done } = await reader.read(); if (done) break`). `require-network-timeout` skips `*.test.*` / `*.spec.*` files.

## 5.0.5

### Patch Changes

- **🐛 Fix** — stop reporting guards the rule could not read, found by linting the source of Vite, NestJS, ESLint, Fastify, Express and Hono

  `no-missing-null-checks` now understands a `while` / `for` test as a guard on its body, a truthy guard over a computed link (`if (m) { m[1] }`), `!x || x.y`, `x == null || x.y`, `Boolean(x) && x.y`, `x != null && x.y` (or `!== null` together with `!== undefined`), a guard in any conjunct of a left-nested `&&`, and a guard branch that ends in a call to a function declared `never` in the same file (or `process.exit()`). A binding filled by a closure declared after its reader no longer counts as never written, a destructured element no longer inherits its container's evidence, and `q.pop()` / `q.shift()` directly behind a `q.length` loop or `if` test is no longer a nullable read (not across a repeating loop, a second removal, or a write to the array). On ESLint's own `lib/` this takes 62 findings to 16; the 16 left are unguarded `exec` / `match` / `find` results. Lookalikes (a read after the loop, `do … while`, `x || x.y`, a second `pop()` in one iteration, a closure over a binding nothing writes) still report.

  `no-silent-errors` now defaults `allowWithComment` to `true`, as ESLint core `no-empty` does: a catch whose block holds a reason in prose (three or more words, not a placeholder), or that carries one after its closing brace on the same line, is documented, not silent. A bare `catch {}`, `// Empty` and `/* handle later */` still report. Set `allowWithComment: false` to restore the old behaviour.

## 5.0.4

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

## 5.0.3

### Patch Changes

- **📚 Docs** — ship an AGENTS.md that tells AI assistants how to enable the plugin and what each preset catches

  Generated from the package's own presets and rules, so it cannot drift. `eslint-plugin-secure-coding`: the README no longer shows `...configs.recommended` spread into an array, which threw "not iterable".

## 5.0.2

### Patch Changes

- **📚 Docs** — npm descriptions lead with what people search for

  Each description now opens with the search phrase, such as "ESLint NestJS security rules — …" instead of "ESLint plugin for NestJS security — …". npm search ranks that opening phrase above download counts, so the old wording kept these packages out of the results for searches like "eslint security". The oxlint-plugin-* aliases open the same way, with "Oxlint". No rule or code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.4`

## 5.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.1`

## 5.0.0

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

## 4.2.1

### Patch Changes

- **🐛 Fix** — rules now decide by code structure, found by the new Quint fidelity models.

  - `require-network-timeout`: a request is recognised by binding, not by name. A local `fetch` or a local object named `axios` is not reported; `globalThis.fetch`, a renamed or required axios, `axios['get']`, `axios(config)` and `axios.request(config)` are. The config is read from the slot the axios method defines, so `axios.post(url, body, { timeout })` is bounded and a `timeout` field in the request body is not. `axios.create` and `axios.isCancel` send no request and are no longer reported. A quoted or computed `timeout` key counts, a `const`-bound options literal is resolved, and options the file cannot see (a parameter, a spread of one) are no longer reported.
  - `error-message`: a local class named `Error` is no longer reported; `globalThis.Error()`, `new Error(undefined)` and an empty or blank template literal are.
  - `no-missing-error-context`: an object literal with a `message` key carries a message, and a file-declared subclass whose constructor passes a message to `super` can be thrown with no argument. With `requireStackTrace`, a file-declared class is an Error by its `extends` clause, not by whether its name ends in "Error".
  - `no-await-in-loop`: a loop that feeds an awaited value into its next iteration (a cursor the test reads, an accumulator passed to the next await, a status that decides a `break` or `return`) is no longer reported. `allowWhile` now covers do-while loops.
  - `no-missing-null-checks`: destructuring a value with null evidence (`const { name } = users.find(…)`) is reported like the property read it performs.
  - `no-unsafe-type-narrowing`: the angle-bracket and mixed spellings of a double assertion (`<T>(<unknown>x)`, `<T>(x as unknown)`, `(<unknown>x) as T`) are reported.
  - `no-unhandled-promise`: a promise created in a `try` block without `await` (or in its `catch` / `finally`) is reported; the try block cannot catch its rejection.

## 4.2.0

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

## 4.1.12

### Patch Changes

- **🐛 Fix** — five FP/FN rule defects found by the burgee sweep

  Each was adversarially verified against the rule's own documented contract
  before a line was changed.

  - `react-features/hooks-exhaustive-deps`: the hook callback's own parameters
    were reported as missing dependencies, and the suggestion's fixer rewrote
    working code into a `ReferenceError`.
  - `secure-coding/no-redos-vulnerable-regex`: `(?:a|a)+` escaped the
    identical-alternatives detector because its regex swallowed the `?:`, and
    every `/v` pattern using a `\p{...}` escape was silently dropped as
    "unparseable" because `unicodeSets` never reached the analyser.
  - `secure-coding/detect-object-injection`: a counter declared in a `for` head
    was cleared on its declaration alone, so reassigning it from user input
    inside the loop body went unreported. The same reassignment now also
    disqualifies an Array-callback index parameter (`(v, i) => { i = k; … }`).
  - `reliability/no-unhandled-promise` and the `maintainability` fork of the same
    rule: appending `.finally(cleanup)` silenced the chain, though `.finally`
    does not handle a rejection. A handler-less
    `.catch()` / `.catch(undefined)` / `.catch(null)` no longer counts as
    handling the chain either.

## 4.1.11

### Patch Changes

- **🐛 Fix** — `no-unhandled-promise` dropped `ignoreInTests` on `.mts` / `.cts` / `.mjs` / `.cjs`

  The predicate was `/\.(test|spec)\.(ts|tsx|js|jsx)$/` — an alternation that never learned about the ESM and CommonJS module extensions. The same source body, with only the filename varied at default options:

  ```text
  c.test.ts  -> 0 reports      c.test.mts -> 1 report
  c.test.tsx -> 0 reports      c.test.cts -> 1 report
  c.test.js  -> 0 reports      c.test.mjs -> 1 report
  c.test.jsx -> 0 reports      c.test.cjs -> 1 report
  ```

  A default-on option silently stopped applying, with no signal to the user, on a HIGH-severity CWE-tagged rule. `.test.mjs` and `.test.mts` are ordinary in `"type": "module"` packages and under Node's native test runner; this repo ships one itself in `eslint-formatter-sarif`.

  The documented contract is ecosystem-wide and extension-agnostic: `scripts/document-rule-options.ts` defines `ignoreInTests` once, for every plugin, as "Skip this rule in `*.test.*` / `*.spec.*` files", and the devkit implements that as `[cm]?[jt]sx?`.

  Both copies now read `/\.(test|spec)\.[cm]?[jt]sx?$/` — byte-for-byte the extension tail of the devkit's own `TEST_BASENAME`. The two rules are separate drifted files rather than a shared module, so each was fixed.

  Deliberately **not** switched to the devkit's `isTestFilePath` helper: that also exempts `fixture|mock|e2e-spec|stories|story` basenames and whole test _directories_, which would silence the rule on `.stories.ts` and on everything under `__tests__/`. That is a much larger behavior change than the extension defect being fixed here, and it is unmeasured. A comment at both sites records the reasoning so the next reader does not helpfully swap the helper in.

  Roughly a dozen other rules across the repo still hand-roll the same stale alternation; they are out of scope here and noted for a separate pass.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.6`

## 4.1.10

### Patch Changes

- **🐛 Fix** — four false positives found by sweeping the plugins over a real corpus

  Each was minimized to a standalone snippet, reproduced under `RuleTester`, and
  then argued against by an independent reviewer before any code changed. Three
  further candidates were rejected at that gate and are not in this release.

  **`no-missing-error-context` (reliability + maintainability)** — a message bound
  to a `const` one line above the `throw` reported "Thrown error missing message",
  which is false about the node:

  ```ts
  const message = 'The importMeta option is required.';
  throw new TypeError(message); // REPORTED
  ```

  `isProvablyString` already walks through `??`, `||`, `?:` and `+`; it now also
  resolves a single `const` definition. `const m = someVar`, a reassigned `let`,
  and `const m = ''` still report.

  **`require-render-return` (react-features)** — detection was the method name and
  nothing else, so any class with a `render` method — a terminal painter, a canvas,
  a template engine — drew a CRITICAL "must return a value" for a method whose
  contract is to return nothing. Now gated on the React superclass check the
  sibling rules already use.

  **`detect-object-injection` (secure-coding)** — `xs.forEach((v, i) => { dst[i] = v })`
  drew CVSS 9.8 on a key ECMA-262 guarantees is a Number, while the identical
  `for` counter was silent. The exemption is gated on the receiver being provably
  an Array: `Map`, `Set`, `Headers`, `FormData` and `URLSearchParams` pass a string
  KEY in that slot and still report.

  **`no-console-spaces` (conventions)** — the fixer deleted newlines from program
  output. `console.log('code=%j\n', code)` was rewritten to drop the `\n`, which
  reaches stdout; `util.format` appends the inter-argument space _after_ a trailing
  newline rather than absorbing it. The predicate and the fixer are both narrowed
  to the literal space that separator actually inserts.

- **🐛 Fix** — four more rules dropped `ignoreInTests` on `.mts` / `.cts` / `.mjs` / `.cjs`

  `no-silent-errors`, `no-missing-error-context`, `no-missing-null-checks` and `no-unsafe-type-narrowing` each hand-rolled `/\.(test|spec)\.(ts|tsx|js|jsx)$/` — an alternation that never learned about the ESM and CommonJS module extensions. The same source body, with only the filename varied at default options:

  ```text
  c.test.ts  -> 0 reports      c.test.mts  -> 1 report
                               c.spec.cjs  -> 1 report
  ```

  A default-on option silently stopped applying, with no signal to the user. `.test.mts` and `.test.mjs` are ordinary in `"type": "module"` packages and under Node's native test runner, which is exactly where the burgee corpus sweep that surfaced this lints.

  The documented contract is ecosystem-wide and extension-agnostic. `BENCHMARK-CRITERIA.md` requires every rule to self-skip test files "by path and by filename (`*.spec.*`, `*.test.*`)", and the devkit's own `TEST_BASENAME` implements that tail as `[cm]?[jt]sx?` — pinned by `skip-test-files.test.ts`, which asserts that `src/handler.spec.mts` **is** a test file.

  All four now read `/\.(test|spec)\.[cm]?[jt]sx?$/` — byte-for-byte the extension tail of `TEST_BASENAME`. They are separate drifted files rather than a shared module, so each was fixed.

  Deliberately **not** switched to the devkit's `isTestFilePath` helper: that also exempts `fixture|mock|e2e-spec|stories|story` basenames and whole test _directories_, which would silence these rules on `.stories.ts` and on everything under `__tests__/`. That is a much larger, unmeasured behavior change than the extension defect being fixed here. A comment at each site records the reasoning.

  This is the follow-up the sibling fix for `no-unhandled-promise` explicitly deferred ("roughly a dozen other rules share the stale alternation; out of scope here"). `no-unhandled-promise` itself is untouched — its fix is already in flight on another branch.

  Six fixtures per rule failed before the fix and pass after; two further fences per rule (option off, and a production `.mts`) passed before as well, by construction — they guard against over-widening rather than witness the defect. No pre-existing test changed.

## 4.1.9

### Patch Changes

- **🐛 Fix** — `no-await-in-loop` no longer reports an await in a loop header slot that is evaluated once (`for...of`/`for...in` iterable, `for` init), and no longer reports one await once per enclosing loop. `for (const p of await Promise.all(xs.map(f)))` costs 1x latency, not Nx, and is the `Promise.all` remedy the rule prescribes. Per-iteration header slots — a `for` test/update, a `while`/`do-while` test, a for-of binding default — stay reported, and a once-evaluated head inside an outer loop is attributed to that outer loop.
- **🐛 Fix** — FP/FN sweep against the burgee corpus — three confirmed rule defects.

  - `no-silent-errors` (maintainability + reliability): `allowWithComment` only examined
    comments above the `catch` keyword, so the canonical placement — the explanation
    inside the block — could not satisfy it. The above-the-catch window is kept and a
    range-scoped scan of the block is added beside it.
  - `consistent-existence-index-check` (conventions): an undocumented parent-type
    allowlist withheld the one autofix the docs promise whenever the call was nested
    (under `!`, inside `&&`, as an argument, array element, or conditional branch).
    Recovers 14 withheld autofixes on the corpus.
  - `no-unnecessary-rerenders` (react-features): a multi-line prop was interpolated raw
    into the message, breaking the documented first line down to the bare token `⚡ {`.
    Whitespace is now collapsed before truncation.

## 4.1.8

### Patch Changes

- **🐛 Fix** — `no-silent-errors`'s `allowWithComment` no longer disarms the rest of the file

  The proximity check had no lower bound: for a comment _below_ the catch,
  `catchStart.line - comment.loc.end.line` is negative, which satisfies `<= 2` at any
  distance. One stray `// TODO` or `// legacy` anywhere later in the file silenced every
  empty catch above it — two of them 988 lines up, in the case that surfaced this.

  The window is now bounded at both ends, matching the sibling `no-unsafe-type-narrowing`
  fix. Distance 0 is kept, so a comment trailing the catch's own line still counts. Both
  copies of the rule carried the identical expression; both are fixed.

## 4.1.7

### Patch Changes

- **🐛 Fix** — `no-unsafe-type-narrowing`'s `allowWithComment` no longer disarms the whole file

  Two compounding defects. `/known/i` matched inside **unknown** — the word most likely to
  appear next to an `as unknown as T` cast — and `/safe/i` matched inside **unsafe**, so a
  comment condemning a cast whitelisted it. Both keywords are now word-bounded, which keeps
  the intended `// known to be this type` and `// safe - validated above` working.

  Separately, the proximity check had no lower bound: for a comment _below_ the assertion the
  line distance goes negative, which satisfies `<= 1` at any range. One trailing comment
  silenced every assertion above it — 988 lines away, in the case that surfaced this.

- **🐛 Fix** — two rules that could not report anything

  **`react-features/static-property-placement` now works.** Its grouping check ended in an empty `if` — the `context.report` had been deleted alongside a genuinely unreachable branch beside it, leaving a condition whose answer nobody used. The rule ships under two export names, so a config that enables every rule of every plugin got it at `error` and never heard from it. Its 21 `valid` cases all passed, and none of them could have failed: a rule with no `context.report` satisfies every valid case ever written for it.

  The question it asked was wrong too. Two **adjacent** static properties from different groups is what correct grouping looks like; the defect is a group **resuming** after another group came between it and its earlier members. That is now what it reports. A static property belonging to no configured group does not break a group — nothing says it does not belong there. `static [propTypes] = {}` is also no longer read as the property `propTypes`; a computed key is whatever the variable holds.

  **`reliability/no-jsdoc-terminator-in-example` is deprecated.** It looks for `*/` inside a JSDoc `@example`, and a block comment ends at its _first_ `*/` — so a comment's value can never contain one. Constructing the case produces a parse error, not a finding. Nothing you can write will make this rule fire, which is why it has no defect cases. Remove it from your config; `findTerminatorsInExamples` remains exported and unit-tested.

## 4.1.6

### Patch Changes

- **🐛 Fix** — `no-missing-null-checks` follows four more guards it already meant to follow

  Each of these is a check the rule accepts in one spelling and missed in another.

  - **A computed link continues a chain.** `rootGuards` read the relation off the source text — `response` covers `response.data.items` because that text starts with `response.`. An index does not, so a check on `m` did not cover `m[0]`, and `const m = /x/.exec(s); return m ? m[0].length : 0` reported. `chainStartsWith` accepts `.`, `[`, `?.` and `!` as continuations.
  - **A ternary guards one arm, and which one depends on the test.** Only the consequent was read, so `winner === undefined ? 'unset' : winner.value` reported the arm that can only run when `winner` is present.
  - **Short-circuit `&&` covers its whole right operand.** The walk took one fixed step up from the access, which found `m && m[1]` and missed `m && hasAnyFlag(m[1] as string)` — the same guard with a call and a type assertion in between.
  - **A try/catch that cannot fall through ends a branch.** `if (seam === undefined) { try { return run() } catch (err) { throw err } }` left `seam` unguarded afterwards, because `endsInExit` read only the block's last statement and a `TryStatement` was not one of the forms it knew.

  Twenty-five findings across burgee's parser and yargs façade go to zero.

- **🐛 Fix** — `no-missing-error-context` reads three more shapes of throw

  - **`throw Error(msg)`** — the Error constructors work without `new` and build the same object; the spec says so and yargs writes it that way. The rule only looked at `NewExpression`, so the callable form read as a throw with no message. `hasErrorStack` had the same gap.
  - **A message built with a fallback** — only a string literal or a template literal counted as a message, so `throw new Error(message ?? \`Expected values to be strictly equal\`)`read as empty. A reader can see that a nullish-coalescing, a logical-or, a ternary or a concatenation yields a string when a branch of it does, and`isProvablyString`now says so. A bare`new Error(someVar)`still reports: nothing at the throw site says what`someVar` holds.
  - **`throw new ActionRequired(spec)`** — a custom error class carrying its context in the constructor was already accepted when its name ENDED in "Error". A class named for what happened rather than for its base got nothing. The name is no longer consulted; only the eight built-in Error constructors keep the stricter reading of their first argument.

- **🐛 Fix** — `no-unhandled-promise` no longer reports a promise whose value is used

  A promise floats when its value is discarded, not whenever it is unawaited. The rule reported every promise in a value position — assigned to a binding, passed as an argument, set as a property, returned — and none of those sites is where a `.catch` belongs. `Promise.race([work(), work()])` drew three findings for one expression: the race, and each promise the race consumes.

  `isValueConsumed` walks from the promise to the first parent that either discards it (an expression statement, a non-final comma operand) or uses it. `void p` stays a discard: `ignoreVoidExpressions` is the option for that and it is off by default. An argument counts as consumed only when the receiving call settles what it is given — `Promise.all` and friends — so `console.log(fetch(url))` still reports the inner call, which was a deliberate decision and stays one.

  Two smaller shapes with the same cause: `p.then(onFulfilled, onRejected)` carries its rejection handler in the second argument, and only `.catch` and `.finally` had counted; and the `maintainability` copy had no return-delegation guard at all, so `return work().then(…)` reported under that plugin and not under its twin.

  Across burgee's ported commander and yargs façades this moves 82 findings to 4, and the 4 that remain are floating `.then()` calls with nothing to settle them.

## 4.1.5

### Patch Changes

- **🐛 Fix** — `no-missing-null-checks` reads `'k' in x` and optional-chain guards as narrowing

  Two shapes TypeScript accepts as narrowing reported as a possible null dereference when the rule ran without type information:

  ```ts
  const value = 'value' in token ? token.value : undefined; // reported token.value
  if (found?.[1] !== undefined) return found[1]; // reported found[1]
  ```

  `in` throws on `null` and `undefined`, so the consequent of an `in` test runs only with an object; an optional chain is non-nullish only when its root was. Both now count as a guard for the object they name, in an `if` test and in a ternary. Equality to `undefined` (`found?.[1] === undefined`), `x` on the left of `in`, a chain rooted at a different object, and the alternate arm of the ternary all still report.

  Reported by a CLI parser that had turned the rule off over exactly these lines.

- **🐛 Fix** — `no-unhandled-promise` no longer treats a function-typed parameter as its enclosing async function

  Inside an `async` function, every call to a parameter reported as an unhandled promise:

  ```ts
  async function main(argv: string[], write: (s: string) => void) {
    write('hello'); // reported — write returns void
  }
  ```

  The binding resolver returned the definition's node for every kind of definition, and for a parameter that node is the function that declares it — so `write` resolved to `main`, inherited its `async`, and was "evidence" of a promise. A parameter is now evidence only through what the file shows about it: a `() => Promise<…>` annotation or an `async` default still report; a `void`-typed or unannotated parameter does not. Both plugins that ship this rule carry the same fix and the same cases.

## 4.1.4

### Patch Changes

- **🐛 Fix** — `no-missing-null-checks` understands `if (!x) return` and, given types, TypeScript's own narrowing

  The shape of every `getOrNotFound` helper reported on its return:

  ```ts
  const page = source.getPage(slug);
  if (!page) notFound();
  return page.data;
  ```

  The guard analysis skipped `if (!obj)` entirely — inside that guard the object
  IS null — and so never saw what makes the shape safe: the guard leaves. A
  preceding sibling statement whose falsy test names the object (`!x`,
  `x == null`, `undefined === x`, or an `||` of those) and whose consequent ends in
  `return` / `throw` / `continue` / `break` cannot fall through, so nothing after
  it in the same statement list runs with the object null. Only preceding
  siblings count: a read before the guard is the bug the guard was written for,
  a guard inside a nested block says nothing about the list around it, and a
  consequent that does not leave (`if (!x) log()`) still proves nothing.

  When `@typescript-eslint/parser` is configured with `projectService` or
  `project`, the rule additionally asks the checker for the type of the object
  being dereferenced. TypeScript's control-flow narrowing knows what syntax cannot
  — that `notFound(): never` ends the request, that an `asserts` function narrows
  its argument, that a declared `Page` return carries no `undefined` — and a
  non-nullable type is a veto. Veto-only: a nullable type falls through to the
  same evidence gate as before, and `any` / `unknown` say nothing, so types never
  add a finding. Without a program the rule behaves exactly as it did.

  Also fixed in passing: `declare const source: Loader; source.getPage()` reported
  as "declared without an initializer". An ambient declaration has no initializer
  by definition.

## 4.1.3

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

## 4.1.2

### Patch Changes

- **🐛 Fix** — `rows['find'](…)` is the same nullable return as `rows.find(…)`

  The nullable-return gate compared `property.name`, so a subscripted `find`
  or `match` did not register as returning undefined on a miss.

- **🐛 Fix** — a subscripted `.then` chain is recognised, and stops double-reporting

  `no-unhandled-promise` recognised `x["then"]` in one spot and not the other
  two, so `Promise['all']([…])` and a subscripted `.catch` still read as
  unhandled.

  With the chain recognised the rule also stops DOUBLE-reporting: a call inside
  a `p['then'](…)` callback is now correctly a promise callback, so only the
  outer chain — which still has no `.catch` — reports.

- **🧹 Refactor** — nullable-return and promise-static tests ask the null question themselves

  `SET.has(propertyName(node) as string)` reaches the right answer for the wrong
  reason. `propertyName` returns `string | null` because `o[k]` names a property
  the AST cannot read, and that is not the same answer as "named, and not one of
  these" — the cast collapses both, and `Set.prototype.has(null)` being false is
  what made it look correct.

  3 sites across 2 files now ask the two questions separately, via
  `namesOneOf` / `memberPropertyName` from the devkit or an explicit `!== null`.

  No rule behaviour changes: this package's test count and coverage are unchanged.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.0`

## 4.1.1

### Patch Changes

- **🐛 Fix** — Add an install-size badge to the README prelude, linking to each package's packagephobia page. npm renders the README from the last publish, so a badge only appears on npmjs.com after a release.

  Install size rather than bundle size: bundlephobia measures a browser bundle,
  and nobody bundles an ESLint plugin into one, so the number would describe no
  real cost. It was also returning `429` for every package, `react` included.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.2`

## 4.1.0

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

- **🐛 Fix** — **🐛 Fix** — `no-unhandled-promise` silenced a promise passed as an argument

  The nested-argument skip decided on the INNER call rather than the outer one,
  so a genuinely unhandled promise handed to another function went unreported.

  Pinned by a case that fails on the unfixed rule. The same defect existed in
  `eslint-plugin-maintainability`; the two rules share a shape but not a code
  path, and two of the branches are dead in one and live in the other — which is
  why the fix was made and verified separately in each.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.0`

## 4.0.2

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

## 4.0.1

### Patch Changes

- [#599](https://github.com/ofri-peretz/eslint/pull/599) [`43db150`](https://github.com/ofri-peretz/eslint/commit/43db150127c7729f8b4099655fd66d0ea6d4a480) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-missing-null-checks` no longer loses its evidence through an alias or a
  conditional.

  ```js
  const hit = rows.find((r) => r.id === id);
  const alias = hit;
  alias.name; // now reported — one alias used to launder it

  const chosen = flag ? rows.find((r) => r.ok) : null;
  chosen.name; // now reported — a null arm is evidence
  ```

  Found by an adversarial wave written to break the rule shipped in `4.0.0`:
  **11 of 14 genuine null-dereferences walked past it.** Four are now fixed — these two plus a bare `undefined` arm and an alias
  resolved from the wrong scope. The remaining nine need analysis the rule does
  not have and are recorded, each with a cited limit and the condition that reopens
  it, in `benchmarks/rule-corpus/reliability__no-missing-null-checks/SEAL.json`.

- [#599](https://github.com/ofri-peretz/eslint/pull/599) [`43db150`](https://github.com/ofri-peretz/eslint/commit/43db150127c7729f8b4099655fd66d0ea6d4a480) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-missing-null-checks` no longer treats declare-then-assign as a null value.

  ```js
  let childModel = null;
  childModel = result.childModel;
  childModel.hooks; // no longer reported
  ```

  The zero-writes rule was applied to `let x;` but not to `let x = null`, so the
  most common shape in JavaScript reported every use that followed. A `const`
  cannot be reassigned, so a genuine `const c = null; c.value` still reports.

  Found by the 20-repository case ledger, which read **4,954** findings where the
  8-repository corpus read 127 — a 15× per-repo gap that was the fix, not the
  corpus. **4,954 → 1,743.**

- Updated dependencies [[`3854526`](https://github.com/ofri-peretz/eslint/commit/38545268c6028267787a1cb7c0a7e065babad99c), [`16bae7b`](https://github.com/ofri-peretz/eslint/commit/16bae7ba0451ed19757231be60b8ed88abb35d9e), [`5e0e029`](https://github.com/ofri-peretz/eslint/commit/5e0e029acc7ad5877c915d56bea5f4f707983fe6), [`d81469f`](https://github.com/ofri-peretz/eslint/commit/d81469fa2921043b44b1f042e23cb9148ae72c04), [`a22fd9b`](https://github.com/ofri-peretz/eslint/commit/a22fd9b7755f3988739f9d67a7c209b77836612a), [`6f9124e`](https://github.com/ofri-peretz/eslint/commit/6f9124e5e29a7cf7c5e0dde3127bcf219c1538d7)]:
  - @interlace/eslint-devkit@1.17.0

## 4.0.0

### Major Changes

- [#591](https://github.com/ofri-peretz/eslint/pull/591) [`494a8e0`](https://github.com/ofri-peretz/eslint/commit/494a8e0fa9e496d3980e9f65578fd7f8e6736de1) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-missing-null-checks` now requires **positive evidence** that a value may be
  null, instead of reporting every dereference it could not prove safe.

  The old model was a deny-list: report unless the object is provably non-null.
  On real source that is very nearly every property access — **38,674 findings
  across 8 pinned repositories**, where five security plugins together produce 36. Growing the deny-list cannot converge, because the set of things that are
  never null is unbounded without type information.

  A finding now needs one of:

  - `let x;` that is never written — a read of `undefined`
  - `= null` or `= undefined`
  - a platform-documented nullable return: `find`, `findLast`, `pop`, `shift`,
    `match`, `exec`, `getElementById`, `querySelector`, `closest`, `getAttribute`

  ```js
  const hit = rows.find((r) => r.id === id);
  hit.name; // reported — find() returns undefined on a miss

  function f(user) {
    return user.name; // no longer reported — a parameter says nothing
  } //   without types
  ```

  `.get` is deliberately excluded: `Map.prototype.get` is genuinely nullable, but
  `axios.get`, `router.get` and `cache.get` are far more common and are not.

  **Breaking.** A codebase relying on the old blanket reporting will see far
  fewer findings. This is a `major` because the rule's contract changed, not
  merely its tuning.

  Also fixes a guard bug this exposed: `hasNullCheck` matched with
  `leftText.endsWith(objectText)`, so in `wrapper.obj && obj.prop` the guard on
  `wrapper.obj` suppressed the finding on `obj`. A guard now covers only the
  expression it tests and chains that start with it.

  Corpus: 38,674 → 127. CWE recall unchanged at 69/69, zero false positives.

## 3.1.13

### Patch Changes

- [#586](https://github.com/ofri-peretz/eslint/pull/586) [`2c9e4b4`](https://github.com/ofri-peretz/eslint/commit/2c9e4b45ada255806004b5ce187b7d47e664bd35) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-missing-null-checks` now sees through two initialiser shapes it already
  handles when written differently.

  ```js
  var pets = (exports.pets = []); // the init is the ASSIGNMENT, not the array
  const u = require('u'); // the CommonJS twin of `import u from 'u'`
  ```

  The first meant the array literal two tokens away was never inspected, so every
  later use of `pets` drew a CWE-476 report. The second is the twin of the
  `ImportBinding` case the rule already exempts — and a failed `require` _throws_,
  it does not evaluate to null, so a module object is at least as non-null as an
  ESM import binding.

  `require` is resolved as a binding, not matched by spelling: a locally-declared
  `require` is a different function with no such contract, and still reports. Only
  plain `=` chains are unwrapped, because `||=` and `??=` can evaluate to the left
  operand.

  **Scope, honestly:** measured over the 20-repository corpus, this removed 2,977
  of 29,814 findings across 4,000 files — **10%**. This rule is 56% of everything
  `recommended` reports across all 30 plugins, and these two bugs are not why. The
  remaining volume is the rule reporting any member access it cannot prove
  non-null, which in untyped JavaScript is most member accesses.

## 3.1.12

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

- Updated dependencies [[`b59e984`](https://github.com/ofri-peretz/eslint/commit/b59e984f8f98dcb59e6bd5d4ef23a75376821d17), [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25), [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211)]:
  - @interlace/eslint-devkit@1.11.0

## 3.1.11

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

## 3.1.10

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

## 3.1.9

### Patch Changes

- [#364](https://github.com/ofri-peretz/eslint/pull/364) [`86baa02`](https://github.com/ofri-peretz/eslint/commit/86baa026485bf93d63f1523d6eb382e0a40cbb3f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add the ecosystem and oxlint marks to the README logo row. Each plugin now
  leads with Interlace -> its ecosystem (node, nestjs, express, react, mongodb,
  postgresql, mysql, sqlite, prisma, drizzle, knex, typeorm, sequelize, lambda,
  vercel, jwt) -> oxlint -> ESLint; the generic quality plugins carry the row
  without an ecosystem mark. README-only change - no rule behaviour is affected.
  The patch bump is what carries the new README onto npm, which only refreshes a
  package README on publish.

## 3.1.8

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

## 3.1.7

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

## 3.1.6

### Patch Changes

- [#269](https://github.com/ofri-peretz/eslint/pull/269) [`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - docs: dual-logo README header (Interlace mark + ESLint mark side by side) and closing Interlace footer — refreshes the README rendered on npmjs.com. No runtime changes.

- Updated dependencies [[`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad)]:
  - @interlace/eslint-devkit@1.4.2

## 3.1.5

### Patch Changes

- [#252](https://github.com/ofri-peretz/eslint/pull/252) [`d67e395`](https://github.com/ofri-peretz/eslint/commit/d67e3953c2748ad36e6aebe0f24b1d04e518b4d0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix Codecov badge showing "unknown" — switch from flag to component URL format

## 3.1.4

### Patch Changes

- [#141](https://github.com/ofri-peretz/eslint/pull/141) [`38ab670`](https://github.com/ofri-peretz/eslint/commit/38ab670a0221684f4fd3d5dc3c05ddec7458ca2b) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix: remove false `meta.fixable: 'code'` declarations from 21 rules that had no `fix()` function

  Rules that declared `fixable: 'code'` in their ESLint meta without an actual `fix()` implementation would show the ⚡ auto-fix icon in editors and CI formatters but apply no change when `--fix` was run. This patch removes the misleading declaration from:
  - `browser-security/no-clickjacking`
  - `import-next/first`, `named`, `no-barrel-import`, `no-import-module-exports`, `no-namespace`
  - `node-security/no-buffer-overread`, `no-unsafe-dynamic-require`, `no-zip-slip`
  - `react-features/react-no-inline-functions`
  - `reliability/no-jsdoc-terminator-in-example` (uses `suggest`, not auto-fix; corrected to `hasSuggestions: true` only)
  - `secure-coding/no-directive-injection`, `no-electron-security-issues`, `no-graphql-injection`, `no-improper-sanitization`, `no-improper-type-validation`, `no-ldap-injection`, `no-unchecked-loop-condition`, `no-unlimited-resource-allocation`, `no-weak-password-recovery`, `no-xpath-injection`

- [#143](https://github.com/ofri-peretz/eslint/pull/143) [`213cde1`](https://github.com/ofri-peretz/eslint/commit/213cde190ff2aea49ca7c1b533170940f879d9b4) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix(no-missing-null-checks): eliminate 53 false positives via three new narrowing patterns

  Rules that were recognized as null guards are now correctly identified as safe:
  1. **Truthy if guard** — `if (obj) { obj.prop }` — direct truthy check proves non-null. Also covers chains: `if (response)` protects `response.data.items`.
  2. **Short-circuit AND** — `obj && obj.prop` — right side of `&&` only runs when left is truthy.
  3. **Ternary consequent** — `obj ? obj.prop : fallback` — truthy test guards the consequent.

  Also: bumped `beforeAll` timeout to 30 seconds in 7 compatibility test files (`__compatibility__/*.spec.ts`). Native-addon packages routinely exceed the previous 10-second default on a cold ESM load.

- Updated dependencies [[`736a5fe`](https://github.com/ofri-peretz/eslint/commit/736a5fed47e673f6157ea900b29fe2a54e4bc7df)]:
  - @interlace/eslint-devkit@1.4.1

### Bug Fixes

- `no-missing-null-checks`: exempt provably-non-null identifiers (built-in singletons like `Math`, `JSON`, `console`, error classes; catch-clause params; constructor results; top-level imports) from the null-check requirement. Eliminates a large class of false positives without weakening real coverage.
- `no-unhandled-promise`: refined detection (see source diff).

## 3.1.3 — 2026-05-03

## 3.1.2 — 2026-02-09

This was a version bump only for eslint-plugin-reliability to align it with other projects, there were no code changes.

## 3.1.0 — 2026-02-08

This was a version bump only for eslint-plugin-reliability to align it with other projects, there were no code changes.

## 3.0.4 — 2026-02-08

### Bug Fixes

- align codecov component IDs with full package names ([2831b968](https://github.com/ofri-peretz/eslint/commit/2831b968))

### Documentation

- fix changelog header format across all packages ([c3a15082](https://github.com/ofri-peretz/eslint/commit/c3a15082))

### ❤️ Thank You

- Ofri Peretz

## 3.0.3 — 2026-02-06

### Bug Fixes

- align codecov component names and update docs components ([0a59a86c](https://github.com/ofri-peretz/eslint/commit/0a59a86c))

### ❤️ Thank You

- Ofri Peretz

## 3.0.2 — 2026-02-02

This was a version bump only for eslint-plugin-reliability to align it with other projects, there were no code changes.

### Documentation

- 📘 Launched new documentation site: [eslint.interlace.tools](https://eslint.interlace.tools/)
- 📝 Achieved 100% documentation parity (both .md and .mdx files)

## 3.0.1 — 2026-02-02

This was a version bump only for eslint-plugin-reliability to align it with other projects, there were no code changes.

## 3.0.0 — 2026-02-02

This was a version bump only for eslint-plugin-reliability to align it with other projects, there were no code changes.

## 1.0.0 — 2026-01-26

### Added

- Initial stable release with 8 reliability rules
- LLM-optimized error messages for AI-assisted development
- 100% test coverage across all rules
- ESLint 9 flat config support
- TypeScript type definitions for all rule options

### Rules

#### Error Handling (4 rules)

| Rule                       | Description                                   | CWE     |
| :------------------------- | :-------------------------------------------- | :------ |
| `no-unhandled-promise`     | Detect unhandled promise rejections           | CWE-392 |
| `no-silent-errors`         | Detect empty catch blocks that swallow errors | CWE-390 |
| `no-missing-error-context` | Require error context when re-throwing        | CWE-209 |
| `error-message`            | Require meaningful error messages             | CWE-209 |

#### Runtime Safety (4 rules)

| Rule                       | Description                                   | CWE         |
| :------------------------- | :-------------------------------------------- | :---------- |
| `no-missing-null-checks`   | Detect potential null/undefined dereferences  | CWE-476     |
| `no-unsafe-type-narrowing` | Detect unsafe type narrowing patterns         | CWE-704     |
| `require-network-timeout`  | Require timeouts on network requests          | CWE-400     |
| `no-await-in-loop`         | Detect sequential await in loops (N+1 issues) | Performance |

### Presets

- `recommended` - Balanced reliability checks (4 rules as warnings)

### Known Limitations

Documented in `docs/KNOWN-LIMITATIONS.md`:

- `no-unhandled-promises`: Promises in callbacks or async iterators may be missed
- `no-silent-errors`: Intentional suppression vs. actual swallowing is hard to distinguish
- `no-missing-null-checks`: Business-logic guarantees not in types can trigger false positives
