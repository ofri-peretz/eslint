<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-modernization?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="90" /></picture></a>
  &nbsp;&nbsp;
  <a href="https://oxc.rs" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/oxlint-dark.svg"><img src="https://eslint.interlace.tools/logos/oxlint-light.svg" alt="oxlint" height="90" /></picture></a>
</p>

<p align="center">
  Modernization rules — prefer modern ES idioms over legacy patterns.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/oxlint-plugin-modernization" target="_blank"><img src="https://img.shields.io/npm/v/oxlint-plugin-modernization.svg" alt="NPM Version" /></a>
  <a href="https://www.npmjs.com/package/oxlint-plugin-modernization" target="_blank"><img src="https://img.shields.io/npm/dm/oxlint-plugin-modernization.svg" alt="NPM Downloads" /></a>
  <a href="https://packagephobia.com/result?p=oxlint-plugin-modernization" target="_blank"><img src="https://badgen.net/packagephobia/install/oxlint-plugin-modernization" alt="Install Size" /></a>
  <a href="https://opensource.org/licenses/MIT" target="_blank"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="Package License" /></a>
  <a href="https://app.codecov.io/gh/ofri-peretz/eslint/components?components%5B0%5D=eslint-plugin-modernization" target="_blank"><img src="https://codecov.io/gh/ofri-peretz/eslint/graph/badge.svg?component=eslint-plugin-modernization" alt="Codecov" /></a>
  <a href="https://github.com/ofri-peretz/eslint" target="_blank"><img src="https://img.shields.io/badge/Since-Dec_2025-blue?logo=rocket&logoColor=white" alt="Since Dec 2025" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/ofri-peretz/eslint" target="_blank"><img src="https://api.securityscorecards.dev/projects/github.com/ofri-peretz/eslint/badge" alt="OpenSSF Scorecard" /></a>
</p>

## Description

`oxlint-plugin-modernization` is the [oxlint](https://oxc.rs/docs/guide/usage/linter/js-plugins) and [Vite+](https://viteplus.dev/guide/lint) name for [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization). It carries the same rules under the same IDs (`modernization/<rule>`), always at the same version, because it re-exports that package rather than copying it. Installing it does not install ESLint.

## Why These Rules?

### `no-instanceof-array`

`instanceof Array` fails across different realms (iframes, workers). `Array.isArray()` is the correct, reliable check.

```js
// ❌ Bad: Fails across realms
if (value instanceof Array) {
}

// ✅ Good: Works everywhere
if (Array.isArray(value)) {
}
```

### `prefer-at`

`Array.at()` provides cleaner negative index access (ES2022+).

```js
// ❌ Bad: Verbose negative index access
const last = arr[arr.length - 1];

// ✅ Good: Clean ES2022+ syntax
const last = arr.at(-1);
```

### `prefer-event-target`

`EventTarget` is the native browser API and doesn't require Node.js polyfills.

```js
// ❌ Bad: Requires polyfill in browsers
import { EventEmitter } from 'events';

// ✅ Good: Native browser API
const target = new EventTarget();
```

---

## Covered natively by oxlint

oxlint already ships 3 of these 43 rules as built-ins. Enable the built-in instead: it is the same check, runs natively, and running both would report every finding twice. Each rule carries the mapping as `meta.interop.nativeEquivalent`.

| This plugin                         | oxlint built-in               |
| :---------------------------------- | :---------------------------- |
| `modernization/no-instanceof-array` | `unicorn/no-instanceof-array` |
| `modernization/prefer-at`           | `unicorn/prefer-at`           |
| `modernization/prefer-event-target` | `unicorn/prefer-event-target` |

What this package adds to oxlint is the other 40: every rule in the table below that is not listed here.

- **Why** — a linter nobody reads protects nothing. We would rather miss a finding
  than spend your attention on one that was never real.
- **How** — evidence, not names. A rule fires on what the code _does_, resolved
  through the AST and ESLint's own scope analysis.
- **What** — every finding carries its fix, in prose for a human and as structured
  JSON for an agent. Security rules add a CWE mapping and, where assigned, a CVSS score.

That trade costs recall, and we measure it:
[methodology](https://github.com/ofri-peretz/eslint/blob/main/BENCHMARK-METHODOLOGY.md)
· [results](https://github.com/ofri-peretz/eslint/blob/main/BENCHMARK-RESULTS.md)
· [a false positive is a bug](https://github.com/ofri-peretz/eslint/issues).

## Getting Started

```bash
npm install oxlint-plugin-modernization --save-dev
```

### Vite+

```ts
// vite.config.ts
import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    jsPlugins: ['oxlint-plugin-modernization'],
    rules: {
      'modernization/new-for-builtins': 'error',
    },
  },
});
```

### oxlint

```json
{
  "jsPlugins": ["oxlint-plugin-modernization"],
  "rules": {
    "modernization/new-for-builtins": "error"
  }
}
```

That enables one rule as an example; add the ones you want from the table below.

### ESLint

Install [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization) instead. It has the same rules, plus presets for ESLint's flat config.

## 📦 Compatibility

| Package | Version                                                          |
| :------ | :--------------------------------------------------------------- |
| oxlint  | verified on `1.96.0`: CI loads every rule ID through `jsPlugins` |
| Vite+   | `lint.jsPlugins` in `vite.config.ts`                             |
| Node.js | `>=22.13.0`                                                      |

## Rules

**Legend**

| Icon | Description                                                               |
| :--: | :------------------------------------------------------------------------ |
|  💼  | **Recommended**: Included in the recommended preset.                      |
|  ⚠️  | **Warns**: Set to warn in recommended preset.                             |
|  🔧  | **Auto-fixable**: Automatically fixable by the `--fix` CLI option.        |
|  💡  | **Suggestions**: Providing code suggestions in IDE.                       |
|  🚫  | **Deprecated**: This rule is deprecated.                                  |
|  🟢  | **Type-unaware**: AST-only, runs in oxlint JS-plugin tier.                |
|  🟡  | **Type-aware (refining)**: pure-AST primary path; types refine precision. |
|  🟠  | **Type-aware (graceful)**: requires TS program; silent without it.        |

| Rule                                                                                                                                                                                                                         | CWE | OWASP | CVSS | Description                                                                                                    | 🧠  | 💼  | ⚠️  | 🔧  | 💡  | 🚫  |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-: | :---: | :--: | :------------------------------------------------------------------------------------------------------------- | :-: | :-: | :-: | :-: | :-: | :-: |
| [new-for-builtins](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/new-for-builtins?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                   |     |       |      | Require `new` for object-like built-ins and forbid it for primitive wrappers.                                  | 🟢  |     | ⚠️  | 🔧  |     |     |
| [no-global-this](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/no-global-this?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                       |     |       |      | Disallow `this` at the top level of a module or script.                                                        | 🟢  |     | ⚠️  |     |     |     |
| [no-instanceof-array](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/no-instanceof-array?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                             |     |       |      | Prefer Array.isArray() over instanceof Array for reliable type checking across different JavaScript realms…    | 🟢  | 💼  |     |     | 💡  |     |
| [no-new-array](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/no-new-array?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                           |     |       |      | Disallow `new Array(x)` with a single argument.                                                                | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-abort-signal-any](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-abort-signal-any?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                     |     |       |      | Prefer `AbortSignal.any([...])` over an `AbortController` aborted by the `abort` listeners of several signals. | 🟢  |     | ⚠️  |     |     |     |
| [prefer-abort-signal-timeout](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-abort-signal-timeout?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)             |     |       |      | Prefer `AbortSignal.timeout(ms)` over an `AbortController` that only a `setTimeout` aborts.                    | 🟢  |     | ⚠️  |     |     |     |
| [prefer-add-event-listener](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-add-event-listener?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                 |     |       |      | Prefer `addEventListener` over assigning a function to an `on<event>` property.                                | 🟢  |     | ⚠️  |     |     |     |
| [prefer-add-event-listener-options](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-add-event-listener-options?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization) |     |       |      | Prefer an options object over a boolean in `.addEventListener()`.                                              | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-aggregate-error](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-aggregate-error?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                       |     |       |      | Prefer `AggregateError` when throwing a collected array of errors.                                             | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-find](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-find?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                 |     |       |      | Prefer `.find(…)` over the first element of `.filter(…)`.                                                      | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-flat](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-flat?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                 |     |       |      | Prefer `.flat()` over flattening one level by hand.                                                            | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-flat-map](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-flat-map?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                         |     |       |      | Prefer `.flatMap(…)` over `.map(…).flat()`.                                                                    | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-from-async](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-from-async?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                     |     |       |      | Prefer `Array.fromAsync()` over collecting a `for await` loop into an array by hand.                           | 🟢  |     | ⚠️  |     |     |     |
| [prefer-array-from-map](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-from-map?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                         |     |       |      | Prefer the mapping argument of `Array.from()` over a following `.map()`.                                       | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-from-range](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-from-range?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                     |     |       |      | Prefer `Array.from({ length })` over spreading `Array(n).keys()` to build a range.                             | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-index-of](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-index-of?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                         |     |       |      | Prefer `.indexOf()` over `.findIndex()` with a strict-equality callback.                                       | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-iterable-methods](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-iterable-methods?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)         |     |       |      | Prefer iterating an array directly, or through `.keys()`, over `.entries()` when one binding is unused.        | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-last-methods](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-last-methods?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                 |     |       |      | Prefer `.findLast()` and `.reduceRight()` over reversing an array first.                                       | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-array-slice](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-slice?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                               |     |       |      | Prefer `.slice()` over `.splice()` when only reading from the returned array.                                  | 🟢  |     | ⚠️  |     |     |     |
| [prefer-array-some](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-array-some?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                 |     |       |      | Prefer `.some()` over `.filter().length`, `.findIndex() !== -1` and `.find() !== undefined` when checking t…   | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-at](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-at?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                                 |     |       |      | Prefer using Array.at() for accessing elements, especially with negative indices                               | 🟢  |     | ⚠️  |     | 💡  |     |
| [prefer-await](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-await?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                           |     |       |      | Prefer `await` over `.then()`, `.catch()` and `.finally()` chains.                                             | 🟡  |     | ⚠️  |     |     |     |
| [prefer-bigint-literals](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-bigint-literals?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                       |     |       |      | Prefer a `123n` literal over `BigInt(123)` when the value is a constant integer.                               | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-blob-reading-methods](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-blob-reading-methods?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)             |     |       |      | Prefer `Blob#text()` and `Blob#arrayBuffer()` over `FileReader#readAsText()` and `#readAsArrayBuffer()`.       | 🟢  |     | ⚠️  |     |     |     |
| [prefer-block-statement-over-iife](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-block-statement-over-iife?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)   |     |       |      | Prefer a block statement over an immediately invoked function expression that only scopes variables.           | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-boolean-return](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-boolean-return?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                         |     |       |      | Prefer returning a boolean expression directly over an `if` statement that returns `true` and `false`.         | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-classlist-toggle](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-classlist-toggle?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                     |     |       |      | Prefer `classList.toggle(name, force)` over choosing between `classList.add()` and `classList.remove()` wit…   | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-combined-guards](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-combined-guards?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                       |     |       |      | Prefer one combined guard over consecutive `if` statements that exit the same way.                             | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-continue](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-continue?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                     |     |       |      | Prefer an early `continue` over ending a loop body with a large `if` statement.                                | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-date-now](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-date-now?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                     |     |       |      | Prefer `Date.now()` over creating a `Date` object only to read its timestamp.                                  | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-default-parameters](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-default-parameters?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                 |     |       |      | Prefer default parameters and destructuring defaults over fallbacks in the function body.                      | 🟡  |     | ⚠️  |     |     |     |
| [prefer-direct-iteration](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-direct-iteration?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                     |     |       |      | Prefer iterating a collection directly over calling the method that is already its default iterator.           | 🟡  |     | ⚠️  | 🔧  |     |     |
| [prefer-event-target](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-event-target?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                             |     |       |      | Prefer EventTarget over EventEmitter for isomorphic code                                                       | 🟢  |     | ⚠️  |     | 💡  |     |
| [prefer-math-trunc](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-math-trunc?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                 |     |       |      | Prefer `Math.trunc()` over bitwise tricks that truncate a number.                                              | 🟢  |     | ⚠️  |     |     |     |
| [prefer-promise-shorthand](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-promise-shorthand?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                   |     |       |      | Prefer `Promise.resolve()` / `Promise.reject()` over a `new Promise` that only settles once.                   | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-reflect-apply](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-reflect-apply?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                           |     |       |      | Prefer `Reflect.apply()` over `Function#apply()`.                                                              | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-regexp-test](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-regexp-test?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                               |     |       |      | Prefer RegExp#test() over match, search and exec when only existence is used                                   | 🟡  |     | ⚠️  | 🔧  |     |     |
| [prefer-string-slice](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-string-slice?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                             |     |       |      | Prefer `slice()` over the deprecated `substr()` and the inconsistent `substring()`.                            | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-string-trim-start-end](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-string-trim-start-end?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)           |     |       |      | Prefer `trimStart()` and `trimEnd()` over the legacy `trimLeft()` and `trimRight()`.                           | 🟢  |     | ⚠️  | 🔧  |     |     |
| [prefer-template-literal](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-template-literal?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                     |     |       |      | Prefer template literals over string concatenation with runtime values                                         | 🟢  |     | ⚠️  |     |     |     |
| [prefer-type-guard](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-type-guard?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                 |     |       |      | Prefer a type predicate (`x is T`) over `boolean` for a function that only tests the type of its parameter.    | 🟢  |     | ⚠️  |     |     |     |
| [prefer-while](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/prefer-while?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                           |     |       |      | Prefer `while` over a `for` loop that has only a test.                                                         | 🟢  |     | ⚠️  | 🔧  |     |     |
| [throw-new-error](https://eslint.interlace.tools/docs/quality/plugin-modernization/rules/throw-new-error?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization)                                     |     |       |      | Require `new` when throwing a built-in error.                                                                  | 🟢  |     | ⚠️  | 🔧  |     |     |

<!-- AUTO-GENERATED:ECOSYSTEM_TABLE:START - Do not edit manually -->

## 🔗 Related ESLint Plugins

Part of the **Interlace ESLint ecosystem** — AI-native rules with LLM-optimized error messages:

**Security**

| Plugin                                                                                                 |                                                                               Downloads                                                                                | Description                   |
| :----------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------- |
| [`eslint-plugin-anthropic-security`](https://www.npmjs.com/package/eslint-plugin-anthropic-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-anthropic-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-anthropic-security)  | Anthropic SDK security.       |
| [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-browser-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-browser-security)    | XSS, DOM security.            |
| [`eslint-plugin-drizzle-security`](https://www.npmjs.com/package/eslint-plugin-drizzle-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-drizzle-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-drizzle-security)    | Drizzle security.             |
| [`eslint-plugin-express-security`](https://www.npmjs.com/package/eslint-plugin-express-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-express-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-express-security)    | Express middleware hardening. |
| [`eslint-plugin-gemini-security`](https://www.npmjs.com/package/eslint-plugin-gemini-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-gemini-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-gemini-security)     | Google Gemini SDK security.   |
| [`eslint-plugin-grpc-security`](https://www.npmjs.com/package/eslint-plugin-grpc-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-grpc-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-grpc-security)       | gRPC server security.         |
| [`eslint-plugin-jwt-security`](https://www.npmjs.com/package/eslint-plugin-jwt-security)               |        [![downloads](https://img.shields.io/npm/dt/eslint-plugin-jwt-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-jwt-security)        | Token security.               |
| [`eslint-plugin-knex-security`](https://www.npmjs.com/package/eslint-plugin-knex-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-knex-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-knex-security)       | Knex security.                |
| [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-lambda-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-lambda-security)     | AWS Lambda hardening.         |
| [`eslint-plugin-mcp-sdk-security`](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mcp-sdk-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security)    | MCP SDK security.             |
| [`eslint-plugin-mongodb-security`](https://www.npmjs.com/package/eslint-plugin-mongodb-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mongodb-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mongodb-security)    | MongoDB injection.            |
| [`eslint-plugin-mysql-security`](https://www.npmjs.com/package/eslint-plugin-mysql-security)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mysql-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mysql-security)      | MySQL security.               |
| [`eslint-plugin-nestjs-security`](https://www.npmjs.com/package/eslint-plugin-nestjs-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-nestjs-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-nestjs-security)     | NestJS framework hardening.   |
| [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-node-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-node-security)       | Server-side patterns.         |
| [`eslint-plugin-openai-security`](https://www.npmjs.com/package/eslint-plugin-openai-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-openai-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-openai-security)     | OpenAI SDK security.          |
| [`eslint-plugin-postgresql-security`](https://www.npmjs.com/package/eslint-plugin-postgresql-security) | [![downloads](https://img.shields.io/npm/dt/eslint-plugin-postgresql-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-postgresql-security) | PostgreSQL security.          |
| [`eslint-plugin-prisma-security`](https://www.npmjs.com/package/eslint-plugin-prisma-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-prisma-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-prisma-security)     | Prisma security.              |
| [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-secure-coding.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-secure-coding)       | Injection prevention.         |
| [`eslint-plugin-sequelize-security`](https://www.npmjs.com/package/eslint-plugin-sequelize-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-sequelize-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-sequelize-security)  | Sequelize ORM security.       |
| [`eslint-plugin-sqlite-security`](https://www.npmjs.com/package/eslint-plugin-sqlite-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-sqlite-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-sqlite-security)     | SQLite security.              |
| [`eslint-plugin-supabase-security`](https://www.npmjs.com/package/eslint-plugin-supabase-security)     |   [![downloads](https://img.shields.io/npm/dt/eslint-plugin-supabase-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-supabase-security)   | Supabase security.            |
| [`eslint-plugin-typeorm-security`](https://www.npmjs.com/package/eslint-plugin-typeorm-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-typeorm-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-typeorm-security)    | TypeORM security.             |
| [`eslint-plugin-vercel-ai-security`](https://www.npmjs.com/package/eslint-plugin-vercel-ai-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-vercel-ai-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-vercel-ai-security)  | AI SDK security.              |

**Code quality**

| Plugin                                                                                         |                                                                           Downloads                                                                            | Description                               |
| :--------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------- |
| [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-conventions.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-conventions)     | Team-specific habits and styles.          |
| [`eslint-plugin-import-next`](https://www.npmjs.com/package/eslint-plugin-import-next)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-import-next.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-import-next)     | Fast cycle + import-graph analysis.       |
| [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability) | [![downloads](https://img.shields.io/npm/dt/eslint-plugin-maintainability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-maintainability) | Cognitive load and clean-code patterns.   |
| [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization)     |   [![downloads](https://img.shields.io/npm/dt/eslint-plugin-modernization.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-modernization)   | ESNext migration + syntax evolution.      |
| [`eslint-plugin-modularity`](https://www.npmjs.com/package/eslint-plugin-modularity)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-modularity.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-modularity)      | Structural integrity and DDD patterns.    |
| [`eslint-plugin-operability`](https://www.npmjs.com/package/eslint-plugin-operability)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-operability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-operability)     | Production readiness and resource health. |
| [`eslint-plugin-react-a11y`](https://www.npmjs.com/package/eslint-plugin-react-a11y)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-react-a11y.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-react-a11y)      | React accessibility / WCAG.               |
| [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-react-features.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-react-features)  | React best practices and optimization.    |
| [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-reliability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-reliability)     | Runtime stability and error safety.       |
| [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-test-quality.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-test-quality)    | Tests that can actually fail.             |

<!-- AUTO-GENERATED:ECOSYSTEM_TABLE:END -->

## Support

Found a false positive? [Open an issue](https://github.com/ofri-peretz/eslint/issues): that is a bug. If the plugin helped, a star on [ofri-peretz/eslint](https://github.com/ofri-peretz/eslint) helps others find it.

## 📄 License

MIT © [Ofri Peretz](https://github.com/ofri-peretz)

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-modernization?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization"><img src="https://eslint.interlace.tools/images/og-modernization.png" alt="ESLint Interlace Plugin" width="100%" /></a>
</p>

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-modernization?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-modernization" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="70" /></picture></a>
</p>
