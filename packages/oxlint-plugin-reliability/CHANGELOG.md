# oxlint-plugin-reliability

All notable changes to `oxlint-plugin-reliability` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 5.17.0

### Minor Changes

- **🐛 Fix** — `no-unhandled-promise` reports a promise in a `try` block that cannot catch it, matching eslint-plugin-sonarjs `no-try-promise`.
- **✨ Feature** — 10 rules matching eslint-plugin-unicorn (`no-array-sort-for-min-max`, `no-array-splice`, `no-async-iterator-callback`, `no-blob-to-file`, `no-break-in-nested-loop`, `no-canvas-to-image`, `no-collection-bracket-access`, `no-computed-property-existence-check`, `no-conflicting-constraints`, `no-declarations-before-early-exit`).
- **✨ Feature** — 9 rules matching eslint-plugin-unicorn (`no-error-property-assignment`, `no-exports-in-scripts`, `no-for-loop`, `no-global-object-property-assignment`, `no-immediate-mutation`, `no-incomplete-accessor-override`, `no-incorrect-query-selector`, `no-incorrect-template-string-interpolation`, `no-invalid-argument-count`).
- **✨ Feature** — 10 rules matching eslint-plugin-unicorn (`no-invalid-boolean-attribute-value`, `no-invalid-dom-token`, `no-invalid-fetch-options`, `no-invalid-file-input-accept`, `no-invalid-intl-options`, `no-invalid-property-descriptor`, `no-invalid-response-options`, `no-invalid-style-set-property`, `no-invalid-temporal-arithmetic`, `no-invalid-url-protocol-comparison`).

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.17.0`

## 5.16.0

### Minor Changes

- **✨ Feature** — six rules matching eslint-plugin-sonarjs (`no-float-equality`, `no-redundant-truthiness-check`, `no-hardcoded-ip-address`, `no-node-modules-path-import`, `no-stateful-global-regex`, and `no-redundant-type-alias`, which is not in the recommended preset).

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.16.0`

## 5.15.0

### Minor Changes

- **✨ Feature** — wave 3, five rules covering the defect cases of eleven eslint-plugin-unicorn array and class rules: `no-accessor-recursion`, `no-array-concat-in-loop`, `no-ignored-array-this-argument`, `no-array-callback-extra-params` and `no-shared-array-mutation`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.15.0`

## 5.14.0

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.14.0`

## 5.13.9

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.9`

## 5.13.8

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.8`

## 5.13.7

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.7`

## 5.13.6

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.6`

## 5.13.5

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.5`

## 5.13.4

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.4`

## 5.13.3

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.3`

## 5.13.2

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.2`

## 5.13.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.1`

## 5.13.0

### Minor Changes

- **✨ Feature** — three rules matching eslint-plugin-sonarjs (`no-future-reserved-word`, `consistent-new-call`, `no-duplicate-type-constituent`), and wider `no-unhandled-promise` (promise-returning functions, `.finally` chains) and `no-missing-null-checks` (reads after a test that proves the value nullish).

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.13.0`

## 5.12.2

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.12.2`

## 5.12.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.12.1`

## 5.12.0

### Minor Changes

- **✨ Feature** — three promise rules now report what eslint-plugin-promise reports, so each may report more on upgrade (see each rule's "Behaviour" section). `no-double-promise-settle` follows every path through the executor (branches, loops, `switch`, `try`/`catch`/`finally`, nested callbacks) and passes all 31 of `no-multiple-resolved`'s cases. `no-redundant-promise-wrap` also reports `Promise.resolve`/`Promise.reject` returned from `.then(ok, err)` and `.catch` handlers: 51/51 of `no-return-wrap`. `no-unhandled-promise` treats `p["catch"](h)` as `.catch`, ignores Cypress `cy` chains and reports an empty `.then` rejection handler: 31/43 of `catch-or-return`, the rest deliberate (a two-argument `.then` counts as handled).

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.12.0`

## 5.11.0

### Minor Changes

- **✨ Feature** — thirteen promise rules matching eslint-plugin-promise. In `recommended`: `require-then-return` (always-return), `no-nested-then` (no-nesting), `no-callback-in-promise`, `no-promise-in-callback`, `no-finally-callback-return` (no-return-in-finally), `promise-executor-param-names` (param-names) and `valid-promise-method-args` (valid-params) as warnings, and `no-new-promise-static` (no-new-statics) as an error. Exported but off by default: `no-new-promise` (avoid-new), `no-nonstandard-promise-method` (spec-only), `prefer-await-to-callbacks`, `prefer-await-to-then` and `prefer-catch`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.11.0`

## 5.10.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.10.1`

## 5.10.0

### Minor Changes

- **✨ Feature** — eight array, promise and operator rules from unicorn, in `recommended` as warnings. `no-accidental-bitwise-operator` (`obj & obj.prop`), `no-array-push-result` (`return list.push(x)`), `no-async-finally-callback` (`p.finally(async () => ...)`), `require-join-separator` (`list.join()`), `no-confusing-array-splice` (`arr.splice(i, 1, x)`), `no-confusing-array-with` (`arr.with(-1, x)`), `no-combinable-comparison` (`a === b || a < b`) and `require-to-fixed-digits` (`n.toFixed()`). They match unicorn/no-accidental-bitwise-operator, no-return-array-push, no-async-promise-finally, require-array-join-separator, no-confusing-array-splice, no-confusing-array-with, no-double-comparison and require-number-to-fixed-digits-argument.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.10.0`

## 5.9.0

### Minor Changes

- **✨ Feature** — `no-unclosed-spawn-log-fd` reports a log fd from `fs.openSync` handed to a child in `stdio` and never closed in the parent (CWE-775). Seen in Chorus-AIDLC/Chorus#658 and alchaincyf/huashu-chrome#24. Not in `recommended` until a corpus run measures its precision.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.9.0`

## 5.8.0

### Minor Changes

- **✨ Feature** — five call and promise rules from sonarjs and unicorn, in `recommended` as warnings. `no-literal-call` (`5()`), `no-void-result-use` (`const x = save()` where `save` never returns), `no-extra-arguments` (`add(1, 2, 3)` against `add(a, b)`), `no-impossible-char-comparison` (`s[0] === 'ab'`) and `no-double-promise-settle` (`resolve()` after `reject()` on a fall-through path). They match sonarjs/no-literal-call, no-use-of-empty-return-value and no-extra-arguments, and unicorn/no-invalid-character-comparison and no-multiple-promise-resolver-calls.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.8.0`

## 5.7.3

### Patch Changes

- **🐛 Fix** — `no-equality-loop-exit` now reports a loop whose counter sits on the right of the exit test, as in `for (let i = 0; n !== i; i += 3)`.
- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.7.3`

## 5.7.2

### Patch Changes

- **🐛 Fix** — `no-duplicate-branch-body` no longer reports an `else if` whose body matches a branch that is not directly above it. The conditions in between can guard it (`else if (!d)` before `else if (s.key > d.key)`), so merging them reorders the checks.
- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.7.2`

## 5.7.1

### Patch Changes

- **🐛 Fix** — two false positives from an outside-repo scan. `no-identical-operands` no longer reports `x === x` / `x == x` on a plain identifier (the NaN idiom, like `x !== x` already). `no-negated-equality-operand` no longer reports `!a === !b` / `!a !== !b`, the boolean XOR idiom.
- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.7.1`

## 5.7.0

### Minor Changes

- **✨ Feature** — five loop and collection rules from unicorn and sonarjs, in `recommended` as warnings. `no-loop-counter-reassignment` (`i = 0` inside the loop that steps `i`), `no-equality-loop-exit` (`for (…; i != n; i += 2)`), `no-boolean-sort-comparator` (`items.sort((a, b) => a > b)`), `no-shared-fill-reference` (`Array(3).fill({})`) and `no-duplicate-set-entry` (`new Set([1, 1])`). They match sonarjs/updated-loop-counter and no-equals-in-for-termination, and unicorn/no-boolean-sort-comparator, no-array-fill-with-reference-type and no-duplicate-set-values.

  Graded on the incumbents' own tests: 41/41, no upstream tests, 164/183, 106/126, 40/40. The sort and fill misses need type flow we do not do (JSDoc types, imported and generic types, `interface extends Array`, `array[method]`). `no-always-zero-arithmetic` now says the result can also be -0 or NaN.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.7.0`

## 5.6.0

### Minor Changes

- **✨ Feature** — five operator rules from unicorn, in `recommended` as warnings. `no-xor-as-power` (`2 ^ 8` meant as `2 ** 8`), `no-negated-equality-operand` (`!a === b`), `no-repeated-compound-target` (`a += a + b`), `no-always-zero-arithmetic` (`x * 0`, `x & 0`, `0 / x`) and `no-impossible-length-comparison` (`items.length < 0`). They match unicorn/no-xor-as-exponentiation, no-negation-in-equality-check, no-misrefactored-assignment, no-constant-zero-expression and no-impossible-length-comparison.

  Graded on unicorn's own tests: 34/34, 32/34, 79/79, 52/52, 76/77. The two `no-negated-equality-operand` misses are `(!x) === y`, left unreported on purpose (the parentheses mean a boolean compare). The `no-impossible-length-comparison` one is `array["length"] < 0`, which unicorn skips and we report: it is the same impossible compare.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.6.0`

## 5.5.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.5.1`

## 5.5.0

### Minor Changes

- **✨ Feature** — three rules from sonarjs, in `recommended` as warnings. `no-write-only-collection` (a local array, Map or Set that is only filled), `no-empty-collection-read` (a read of a collection that is never filled) and `no-mismatched-loop-counter` (a `for` test and update that share no variable). They match sonarjs/no-unused-collection, no-empty-collection and misplaced-loop-counter, and pass all 17, 33 and 3 of those rules' own valid and invalid cases.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.5.0`

## 5.4.0

### Minor Changes

- **✨ Feature** — five rules for promise combinators, listener removal and nesting. In reliability's `recommended` as errors: `no-await-in-promise-combinator` (`Promise.all([await a, b])` runs the awaited one first, not in parallel), `no-single-promise-combinator` (`Promise.all([p])` wraps one promise for nothing) and `no-inline-listener-removal` (`removeEventListener('x', () => …)` removes nothing). In maintainability's `recommended` as warnings: `no-redundant-promise-wrap` (`return Promise.resolve(x)` inside an async function) and `prefer-merged-if` (an `if` whose only statement is another `if`). They match unicorn/no-await-in-promise-methods, no-single-promise-in-promise-methods, no-invalid-remove-event-listener and no-useless-promise-resolve-reject, and sonarjs/no-collapsible-if.

  no-then-property also reports `export * as then from '...'`, a namespace re-export that makes the module thenable.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.4.0`

## 5.3.0

### Minor Changes

- **✨ Feature** — five rules for copy-paste slips and accidental thenables, all in `recommended`: `no-all-identical-branches` (every branch of an if/else, switch or ternary runs the same code), `no-duplicate-branch-body` (two branches share one multi-statement body), `no-overwritten-element` (`a[i] = x; a[i] = y;`), `no-label-in-switch` (`case 1: … two: …`, a dropped `case`) and `no-then-property` (an object, class or module defining `then`). They match sonarjs/no-all-duplicated-branches, no-duplicated-branches, no-element-overwrite and no-case-label-in-switch, and unicorn/no-duplicate-if-branches and no-thenable.

  The new rules found three copy-paste branches in our own source, now merged with no behaviour change: the consent check in browser-security `no-tracking-without-consent`, a ternary whose three arms read the same body in react-features `no-unnecessary-rerenders`, and a duplicated push in the secure-coding regex parser.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.3.0`

## 5.2.0

### Minor Changes

- **✨ Feature** — five rules for one-character slips that still parse, all in `recommended`: `no-identical-operands` (`a.x === a.x`, `a && a`), `no-combined-case-values` (`case a, b:`), `no-transposed-assignment-operator` (`x =+ y`), `no-overwritten-increment` (`x = x++`) and `no-unthrown-error` (`new FooError()` never thrown). They match sonarjs/no-identical-expressions, comma-or-logical-or-case, non-existent-operator, no-useless-increment and no-unthrown-error, and unicorn/no-duplicate-logical-operands.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.2.0`

## 5.1.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.1.1`

## 5.1.0

### Minor Changes

- **✨ Feature** — new rule no-unbounded-cause-recursion (CWE-674). Reports a function that calls itself on `error.cause`, or maps itself over `error.errors`, with no visited set and no depth bound, so a cyclic cause throws RangeError. Not in `recommended`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.1.0`

## 5.0.9

### Patch Changes

- **🐛 Fix** — no-silent-errors accepts a two-word reason in an empty catch

  With `allowWithComment`, a comment inside an empty catch counted as an explanation only when it matched one of the keywords or ran to three words of prose. `// pre-init — skip` was reported, because the dash is not a word, while a bare `// ignore` passed on the keyword list. Two words that do not open with a placeholder (`todo`, `handle`, `empty`, `nothing`, ...) now count. A single non-keyword word (`// skip`) and a placeholder (`/* handle later */`) still report. The same rule in `eslint-plugin-maintainability` gets the same change. Fixes #1554.

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.9`

## 5.0.8

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.8`

## 5.0.7

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.7`

## 5.0.6

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.6`

## 5.0.5

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.5`

## 5.0.4

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.4`

## 5.0.3

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.3`

## 5.0.2

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.2`

## 5.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.1`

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

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@5.0.0`

## 4.2.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@4.2.1`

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

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-reliability@4.2.0`
