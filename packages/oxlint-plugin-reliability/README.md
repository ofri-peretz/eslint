<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-reliability?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="90" /></picture></a>
  &nbsp;&nbsp;
  <a href="https://oxc.rs" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/oxlint-dark.svg"><img src="https://eslint.interlace.tools/logos/oxlint-light.svg" alt="oxlint" height="90" /></picture></a>
</p>

<p align="center">
  Reliability rules for defensive programming, error handling, and async correctness.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/oxlint-plugin-reliability" target="_blank"><img src="https://img.shields.io/npm/v/oxlint-plugin-reliability.svg" alt="NPM Version" /></a>
  <a href="https://www.npmjs.com/package/oxlint-plugin-reliability" target="_blank"><img src="https://img.shields.io/npm/dm/oxlint-plugin-reliability.svg" alt="NPM Downloads" /></a>
  <a href="https://packagephobia.com/result?p=oxlint-plugin-reliability" target="_blank"><img src="https://badgen.net/packagephobia/install/oxlint-plugin-reliability" alt="Install Size" /></a>
  <a href="https://opensource.org/licenses/MIT" target="_blank"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="Package License" /></a>
  <a href="https://app.codecov.io/gh/ofri-peretz/eslint/components?components%5B0%5D=eslint-plugin-reliability" target="_blank"><img src="https://codecov.io/gh/ofri-peretz/eslint/graph/badge.svg?component=eslint-plugin-reliability" alt="Codecov" /></a>
  <a href="https://github.com/ofri-peretz/eslint" target="_blank"><img src="https://img.shields.io/badge/Since-Dec_2025-blue?logo=rocket&logoColor=white" alt="Since Dec 2025" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/ofri-peretz/eslint" target="_blank"><img src="https://api.securityscorecards.dev/projects/github.com/ofri-peretz/eslint/badge" alt="OpenSSF Scorecard" /></a>
</p>

## Description

`oxlint-plugin-reliability` is the [oxlint](https://oxc.rs/docs/guide/usage/linter/js-plugins) and [Vite+](https://viteplus.dev/guide/lint) name for [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability). It carries the same rules under the same IDs (`reliability/<rule>`), always at the same version, because it re-exports that package rather than copying it. Installing it does not install ESLint.

## Why These Rules?

### `no-silent-errors`

Empty catch blocks hide errors, making debugging impossible.

```ts
// ❌ Bad: Silent error swallowing
try {
  await processPayment(order);
} catch (e) {
  // Error is silently ignored!
}

// ✅ Good: Handle or log the error
try {
  await processPayment(order);
} catch (e) {
  logger.error('Payment processing failed', { orderId: order.id, error: e });
  throw new PaymentError('Payment failed', { cause: e });
}
```

### `no-missing-null-checks`

Catches potential `null` or `undefined` dereferences.

```ts
// ❌ Bad: Potential runtime error
function greet(user: User | null) {
  return `Hello, ${user.name}`; // TypeError if user is null!
}

// ✅ Good: Null-safe access
function greet(user: User | null) {
  return user ? `Hello, ${user.name}` : 'Hello, guest';
}
```

### `require-network-timeout`

Network requests without timeouts can hang indefinitely.

```ts
// ❌ Bad: No timeout, can hang forever
const response = await fetch('/api/data');

// ✅ Good: Request with timeout
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 5000);

const response = await fetch('/api/data', {
  signal: controller.signal,
});
clearTimeout(timeoutId);
```

### `no-await-in-loop`

Sequential awaits in loops cause N+1 performance issues.

```ts
// ❌ Bad: Sequential requests (slow)
for (const id of userIds) {
  const user = await fetchUser(id); // N sequential requests
  results.push(user);
}

// ✅ Good: Parallel requests (fast)
const results = await Promise.all(userIds.map((id) => fetchUser(id)));
```

---

## Covered natively by oxlint

oxlint already ships 2 of these 106 rules as built-ins. Enable the built-in instead: it is the same check, runs natively, and running both would report every finding twice. Each rule carries the mapping as `meta.interop.nativeEquivalent`.

| This plugin                    | oxlint built-in           |
| :----------------------------- | :------------------------ |
| `reliability/error-message`    | `unicorn/error-message`   |
| `reliability/no-await-in-loop` | `eslint/no-await-in-loop` |

What this package adds to oxlint is the other 104: every rule in the table below that is not listed here.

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
npm install oxlint-plugin-reliability --save-dev
```

### Vite+

```ts
// vite.config.ts
import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    jsPlugins: ['oxlint-plugin-reliability'],
    rules: {
      'reliability/consistent-new-call': 'error',
      'reliability/no-all-identical-branches': 'error',
      'reliability/no-async-iterator-callback': 'error',
      'reliability/no-await-in-promise-combinator': 'error',
      'reliability/no-collection-bracket-access': 'error',
      'reliability/no-combined-case-values': 'error',
      'reliability/no-conflicting-constraints': 'error',
      'reliability/no-duplicate-branch-body': 'error',
      'reliability/no-duplicate-type-constituent': 'error',
      'reliability/no-future-reserved-word': 'error',
      'reliability/no-identical-operands': 'error',
      'reliability/no-incomplete-accessor-override': 'error',
      'reliability/no-incorrect-query-selector': 'error',
      'reliability/no-inline-listener-removal': 'error',
      'reliability/no-invalid-argument-count': 'error',
      'reliability/no-invalid-boolean-attribute-value': 'error',
      'reliability/no-invalid-dom-token': 'error',
      'reliability/no-invalid-fetch-options': 'error',
      'reliability/no-invalid-file-input-accept': 'error',
      'reliability/no-invalid-intl-options': 'error',
      'reliability/no-invalid-property-descriptor': 'error',
      'reliability/no-invalid-response-options': 'error',
      'reliability/no-invalid-style-set-property': 'error',
      'reliability/no-invalid-temporal-arithmetic': 'error',
      'reliability/no-invalid-url-protocol-comparison': 'error',
      'reliability/no-label-in-switch': 'error',
      'reliability/no-new-promise-static': 'error',
      'reliability/no-node-modules-path-import': 'error',
      'reliability/no-overwritten-element': 'error',
      'reliability/no-overwritten-increment': 'error',
      'reliability/no-silent-errors': 'error',
      'reliability/no-single-promise-combinator': 'error',
      'reliability/no-then-property': 'error',
      'reliability/no-transposed-assignment-operator': 'error',
      'reliability/no-unthrown-error': 'error',
      'reliability/require-network-timeout': 'error',
    },
  },
});
```

### oxlint

```json
{
  "jsPlugins": ["oxlint-plugin-reliability"],
  "rules": {
    "reliability/consistent-new-call": "error",
    "reliability/no-all-identical-branches": "error",
    "reliability/no-async-iterator-callback": "error",
    "reliability/no-await-in-promise-combinator": "error",
    "reliability/no-collection-bracket-access": "error",
    "reliability/no-combined-case-values": "error",
    "reliability/no-conflicting-constraints": "error",
    "reliability/no-duplicate-branch-body": "error",
    "reliability/no-duplicate-type-constituent": "error",
    "reliability/no-future-reserved-word": "error",
    "reliability/no-identical-operands": "error",
    "reliability/no-incomplete-accessor-override": "error",
    "reliability/no-incorrect-query-selector": "error",
    "reliability/no-inline-listener-removal": "error",
    "reliability/no-invalid-argument-count": "error",
    "reliability/no-invalid-boolean-attribute-value": "error",
    "reliability/no-invalid-dom-token": "error",
    "reliability/no-invalid-fetch-options": "error",
    "reliability/no-invalid-file-input-accept": "error",
    "reliability/no-invalid-intl-options": "error",
    "reliability/no-invalid-property-descriptor": "error",
    "reliability/no-invalid-response-options": "error",
    "reliability/no-invalid-style-set-property": "error",
    "reliability/no-invalid-temporal-arithmetic": "error",
    "reliability/no-invalid-url-protocol-comparison": "error",
    "reliability/no-label-in-switch": "error",
    "reliability/no-new-promise-static": "error",
    "reliability/no-node-modules-path-import": "error",
    "reliability/no-overwritten-element": "error",
    "reliability/no-overwritten-increment": "error",
    "reliability/no-silent-errors": "error",
    "reliability/no-single-promise-combinator": "error",
    "reliability/no-then-property": "error",
    "reliability/no-transposed-assignment-operator": "error",
    "reliability/no-unthrown-error": "error",
    "reliability/require-network-timeout": "error"
  }
}
```

These are the rules the plugin recommends (💼 in the table below), minus the ones oxlint already ships natively.

### ESLint

Install [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability) instead. It has the same rules, plus presets for ESLint's flat config.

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

| Rule                                                                                                                                                                                                                                       |   CWE    | OWASP | CVSS | Description                                                                                                    | 🧠  | 💼  | ⚠️  | 🔧  | 💡  | 🚫  |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: | :---: | :--: | :------------------------------------------------------------------------------------------------------------- | :-: | :-: | :-: | :-: | :-: | :-: |
| [consistent-new-call](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/consistent-new-call?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                               |          |       |      | Disallow calling the same function both with and without `new`.                                                | 🟢  | 💼  |     |     |     |     |
| [error-message](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/error-message?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                           |          |       |      | Enforce providing a message when creating built-in Error objects for better debugging. This rule is part of…   | 🟢  |     |     |     | 💡  |     |
| [no-accessor-recursion](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-accessor-recursion?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                           |          |       |      | Disallow a getter that reads its own property, or a setter that writes it, through `this`.                     | 🟢  |     | ⚠️  |     |     |     |
| [no-accidental-bitwise-operator](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-accidental-bitwise-operator?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                         |          |       |      | Disallow a bitwise AND or OR where the operands show a logical operator was meant.                             | 🟢  |     | ⚠️  |     |     |     |
| [no-all-identical-branches](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-all-identical-branches?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                   |          |       |      | Disallow conditionals whose branches all do the same thing.                                                    | 🟢  | 💼  |     |     |     |     |
| [no-always-zero-arithmetic](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-always-zero-arithmetic?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                   |          |       |      | Disallow `x * 0`, `x & 0` and `0 / x`, which are always zero whatever `x` is.                                  | 🟢  |     | ⚠️  |     |     |     |
| [no-array-callback-extra-params](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-array-callback-extra-params?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                         |          |       |      | Disallow passing a function whose optional second parameter would receive the array index.                     | 🟠  |     | ⚠️  |     |     |     |
| [no-array-concat-in-loop](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-array-concat-in-loop?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Disallow `acc = acc.concat(x)` on an array that started empty outside the loop.                                | 🟢  |     | ⚠️  |     |     |     |
| [no-array-push-result](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-array-push-result?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                             |          |       |      | Disallow using the result of `Array#push()` / `Array#unshift()`, which is the new length, not the array.       | 🟢  |     | ⚠️  |     |     |     |
| [no-array-sort-for-min-max](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-array-sort-for-min-max?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                   |          |       |      | Disallow sorting an array only to read its minimum or maximum                                                  | 🟠  |     |     |     |     |     |
| [no-array-splice](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-array-splice?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                       |          |       |      | Prefer `toSpliced()` on a local array nothing else holds                                                       | 🟠  |     |     |     |     |     |
| [no-async-finally-callback](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-async-finally-callback?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                   |          |       |      | Disallow an async function as a `Promise#finally()` callback, whose rejection replaces the original result.    | 🟢  |     | ⚠️  |     |     |     |
| [no-async-iterator-callback](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-async-iterator-callback?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                 |          |       |      | Disallow async callbacks in synchronous iterator helpers                                                       | 🟠  | 💼  |     |     |     |     |
| [no-await-in-loop](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-await-in-loop?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                     |          |       |      | Disallow await inside loops without considering concurrency implications                                       | 🟢  |     |     |     | 💡  |     |
| [no-await-in-promise-combinator](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-await-in-promise-combinator?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                         |          |       |      | Disallow awaiting an element of the array passed to Promise.all, allSettled, any or race.                      | 🟢  | 💼  |     |     |     |     |
| [no-blob-to-file](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-blob-to-file?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                       |          |       |      | Disallow wrapping a `Blob` in a `File` that adds nothing                                                       | 🟢  |     |     |     |     |     |
| [no-boolean-sort-comparator](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-boolean-sort-comparator?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                 |          |       |      | Disallow a `sort` / `toSorted` comparator that returns a boolean instead of a number.                          | 🟢  |     | ⚠️  |     |     |     |
| [no-break-in-nested-loop](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-break-in-nested-loop?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Disallow unlabeled `break` in nested loops and switches inside loops                                           | 🟢  |     |     |     |     |     |
| [no-callback-in-promise](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-callback-in-promise?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                         |          |       |      | Disallow calling a Node-style `callback`, `cb`, `next` or `done` from inside a promise chain.                  | 🟢  |     | ⚠️  |     |     |     |
| [no-canvas-to-image](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-canvas-to-image?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                 |          |       |      | Disallow converting a canvas to an image only to draw it again                                                 | 🟠  |     |     |     |     |     |
| [no-collection-bracket-access](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-collection-bracket-access?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                             |          |       |      | Disallow bracket access to keyed collection entries                                                            | 🟠  | 💼  |     |     |     |     |
| [no-combinable-comparison](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-combinable-comparison?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow two comparisons of the same operands that one comparison operator expresses.                          | 🟢  |     | ⚠️  |     |     |     |
| [no-combined-case-values](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-combined-case-values?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Disallow a comma or logical OR in a case test, which matches only one value.                                   | 🟢  | 💼  |     |     |     |     |
| [no-computed-property-existence-check](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-computed-property-existence-check?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)             |          |       |      | Disallow existence checks with a runtime key that the prototype also answers                                   | 🟠  |     |     |     |     |     |
| [no-conflicting-constraints](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-conflicting-constraints?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                 |          |       |      | Disallow form constraints whose minimum is greater than the maximum                                            | 🟢  | 💼  |     |     |     |     |
| [no-confusing-array-splice](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-confusing-array-splice?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                   |          |       |      | Disallow `splice()` / `toSpliced()` calls that replace one element or insert before the last one.              | 🟢  |     | ⚠️  |     |     |     |
| [no-confusing-array-with](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-confusing-array-with?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Disallow `Array#with()` at `array.length` or at a negative literal index.                                      | 🟢  |     | ⚠️  |     |     |     |
| [no-declarations-before-early-exit](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-declarations-before-early-exit?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                   |          |       |      | Disallow declarations before an early exit that only code after it uses                                        | 🟢  |     |     |     |     |     |
| [no-double-promise-settle](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-double-promise-settle?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow settling a promise twice inside its executor.                                                         | 🟢  |     | ⚠️  |     |     |     |
| [no-duplicate-branch-body](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-duplicate-branch-body?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow two branches of one if/else chain or switch with the same body.                                       | 🟢  | 💼  |     |     |     |     |
| [no-duplicate-set-entry](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-duplicate-set-entry?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                         |          |       |      | Disallow the same entry twice in a `new Set([...])` literal.                                                   | 🟢  |     | ⚠️  |     |     |     |
| [no-duplicate-type-constituent](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-duplicate-type-constituent?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                           |          |       |      | Disallow listing the same type twice in a union or intersection.                                               | 🟢  | 💼  |     |     |     |     |
| [no-empty-collection-read](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-empty-collection-read?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow reading or iterating a local array, Map or Set that is never filled.                                  | 🟢  |     | ⚠️  |     |     |     |
| [no-equality-loop-exit](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-equality-loop-exit?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                           |          |       |      | Disallow `==` / `!=` as the exit test of a `for` loop that steps its counter.                                  | 🟢  |     | ⚠️  |     |     |     |
| [no-error-property-assignment](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-error-property-assignment?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                             |          |       |      | Disallow assigning name, stack or cause on a built-in error                                                    | 🟢  |     | ⚠️  |     |     |     |
| [no-exports-in-scripts](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-exports-in-scripts?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                           |          |       |      | Disallow exports in files that start with a hashbang                                                           | 🟢  |     |     |     |     |     |
| [no-extra-arguments](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-extra-arguments?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                 |          |       |      | Disallow passing more arguments than a local function declares.                                                | 🟢  |     | ⚠️  |     |     |     |
| [no-finally-callback-return](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-finally-callback-return?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                 |          |       |      | Disallow returning a plain value from a `Promise#finally()` callback, since the value is discarded.            | 🟢  |     | ⚠️  |     |     |     |
| [no-float-equality](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-float-equality?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                   |          |       |      | Disallow comparing a floating-point value for equality, where binary rounding makes the result unreliable.     | 🟢  |     | ⚠️  |     |     |     |
| [no-for-loop](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-for-loop?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                               |          |       |      | Disallow an index for loop that for...of expresses                                                             | 🟠  |     |     |     |     |     |
| [no-future-reserved-word](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-future-reserved-word?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Disallow naming a variable, parameter, function or class with a future reserved word.                          | 🟢  | 💼  |     |     |     |     |
| [no-global-object-property-assignment](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-global-object-property-assignment?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)             |          |       |      | Disallow assigning a property of the global object                                                             | 🟢  |     |     |     |     |     |
| [no-hardcoded-ip-address](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-hardcoded-ip-address?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Disallow IP addresses written into string literals, which tie code to one deployment.                          | 🟢  |     | ⚠️  |     |     |     |
| [no-identical-operands](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-identical-operands?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                           |          |       |      | Disallow the same operand on both sides of an operator, or twice in a logical chain.                           | 🟢  | 💼  |     |     |     |     |
| [no-ignored-array-this-argument](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-ignored-array-this-argument?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                         |          |       |      | Disallow a `thisArg` passed together with an arrow-function callback on an array method.                       | 🟠  |     | ⚠️  |     |     |     |
| [no-immediate-mutation](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-immediate-mutation?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                           |          |       |      | Disallow mutating a value in the statement right after it is created                                           | 🟢  |     |     |     |     |     |
| [no-impossible-char-comparison](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-impossible-char-comparison?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                           |          |       |      | Disallow comparing one character of a string with a longer string.                                             | 🟢  |     | ⚠️  |     |     |     |
| [no-impossible-length-comparison](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-impossible-length-comparison?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                       |          |       |      | Disallow comparing `.length` or `.size` with a number in a way that is always true or always false.            | 🟢  |     | ⚠️  |     |     |     |
| [no-incomplete-accessor-override](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-incomplete-accessor-override?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                       |          |       |      | Disallow overriding only one half of an inherited getter and setter                                            | 🟢  | 💼  |     |     |     |     |
| [no-incorrect-query-selector](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-incorrect-query-selector?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                               |          |       |      | Disallow misreading what querySelector and querySelectorAll return                                             | 🟢  | 💼  |     |     |     |     |
| [no-incorrect-template-string-interpolation](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-incorrect-template-string-interpolation?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability) |          |       |      | Disallow a template placeholder that is missing its $ or {                                                     | 🟢  |     | ⚠️  |     |     |     |
| [no-inline-listener-removal](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-inline-listener-removal?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                 |          |       |      | Disallow passing a freshly created function to removeEventListener.                                            | 🟢  | 💼  |     |     |     |     |
| [no-invalid-argument-count](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-argument-count?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                   |          |       |      | Disallow calling a function with a number of arguments it does not take                                        | 🟢  | 💼  |     |     |     |     |
| [no-invalid-boolean-attribute-value](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-boolean-attribute-value?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                 |          |       |      | Disallow values such as "false" on HTML boolean attributes                                                     | 🟢  | 💼  |     |     |     |     |
| [no-invalid-dom-token](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-dom-token?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                             |          |       |      | Disallow empty DOM tokens and tokens containing whitespace                                                     | 🟢  | 💼  |     |     |     |     |
| [no-invalid-fetch-options](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-fetch-options?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow a `body` on a `GET` or `HEAD` request                                                                 | 🟢  | 💼  |     |     |     |     |
| [no-invalid-file-input-accept](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-file-input-accept?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                             |          |       |      | Disallow file input `accept` entries that match no file                                                        | 🟢  | 💼  |     |     |     |     |
| [no-invalid-intl-options](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-intl-options?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Disallow `Intl` options that throw or are silently ignored                                                     | 🟢  | 💼  |     |     |     |     |
| [no-invalid-property-descriptor](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-property-descriptor?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                         |          |       |      | Disallow property descriptors that throw or are silently ignored                                               | 🟢  | 💼  |     |     |     |     |
| [no-invalid-response-options](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-response-options?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                               |          |       |      | Disallow `Response` statuses and bodies that throw                                                             | 🟢  | 💼  |     |     |     |     |
| [no-invalid-style-set-property](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-style-set-property?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                           |          |       |      | Disallow `style.setProperty()` arguments the browser ignores                                                   | 🟢  | 💼  |     |     |     |     |
| [no-invalid-temporal-arithmetic](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-temporal-arithmetic?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                         |          |       |      | Disallow `Temporal` arithmetic that always throws                                                              | 🟠  | 💼  |     |     |     |     |
| [no-invalid-url-protocol-comparison](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-invalid-url-protocol-comparison?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                 |          |       |      | Disallow comparing `URL#protocol` with a string it can never equal                                             | 🟢  | 💼  |     | 🔧  |     |     |
| [no-jsdoc-terminator-in-example](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-jsdoc-terminator-in-example?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                         |          |       |      | Detect `*/` sequences inside JSDoc `@example` blocks that prematurely close the JSDoc comment.                 | 🟢  |     |     |     | 💡  |     |
| [no-label-in-switch](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-label-in-switch?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                 |          |       |      | Disallow labels directly inside a switch case, usually a missing case keyword.                                 | 🟢  | 💼  |     |     |     |     |
| [no-literal-call](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-literal-call?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                       |          |       |      | Disallow calling a literal as if it were a function.                                                           | 🟢  |     | ⚠️  |     |     |     |
| [no-loop-counter-reassignment](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-loop-counter-reassignment?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                             |          |       |      | Disallow assigning a `for` loop's counter inside the loop body.                                                | 🟢  |     | ⚠️  |     |     |     |
| [no-mismatched-loop-counter](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-mismatched-loop-counter?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                 |          |       |      | Disallow a `for` loop whose update clause changes a variable its test never checks.                            | 🟢  |     | ⚠️  |     |     |     |
| [no-missing-error-context](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-missing-error-context?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Report a thrown value the code proves carries no message, or no stack trace when that is required.             | 🟢  |     |     |     | 💡  |     |
| [no-missing-null-checks](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-missing-null-checks?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                         | CWE-476  |       |      | ESLint Rule: no-missing-null-checks with LLM-optimized suggestions and auto-fix capabilities.                  | 🟢  |     | ⚠️  |     | 💡  |     |
| [no-negated-equality-operand](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-negated-equality-operand?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                               |          |       |      | Disallow `!a === b`, which compares the negated `a` instead of negating the comparison.                        | 🟢  |     | ⚠️  |     |     |     |
| [no-nested-then](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-nested-then?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                         |          |       |      | Disallow starting a `.then()` or `.catch()` inside the callback of another, which rebuilds the callback pyr…   | 🟢  |     | ⚠️  |     |     |     |
| [no-new-promise](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-new-promise?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                         |          |       |      | Disallow creating a promise with `new Promise()` outside of utility code that wraps a callback API.            | 🟢  |     |     |     |     |     |
| [no-new-promise-static](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-new-promise-static?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                           |          |       |      | Disallow calling `new` on a Promise static method, which throws a TypeError.                                   | 🟢  | 💼  |     | 🔧  |     |     |
| [no-node-modules-path-import](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-node-modules-path-import?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                               |          |       |      | Disallow importing from a path inside node_modules instead of the package name.                                | 🟢  | 💼  |     |     |     |     |
| [no-nonstandard-promise-method](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-nonstandard-promise-method?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                           |          |       |      | Disallow a non-standard `Promise` static or prototype method, which only a library or polyfill provides.       | 🟢  |     |     |     |     |     |
| [no-overwritten-element](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-overwritten-element?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                         |          |       |      | Disallow writing the same element or key twice in a row, which loses the first write.                          | 🟢  | 💼  |     |     |     |     |
| [no-overwritten-increment](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-overwritten-increment?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow `x = x++`, which assigns the old value back and discards the step.                                    | 🟢  | 💼  |     |     | 💡  |     |
| [no-promise-in-callback](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-promise-in-callback?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                         |          |       |      | Disallow starting a promise chain inside a Node-style `(err, data)` callback, where nothing waits for it.      | 🟢  |     | ⚠️  |     |     |     |
| [no-redundant-truthiness-check](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-redundant-truthiness-check?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                           |          |       |      | Disallow testing a variable again inside a branch where an enclosing condition already decided it.             | 🟢  |     | ⚠️  |     |     |     |
| [no-redundant-type-alias](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-redundant-type-alias?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Disallow type aliases that only rename a primitive type or another alias.                                      | 🟢  |     |     |     |     |     |
| [no-repeated-compound-target](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-repeated-compound-target?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                               |          |       |      | Disallow `a += a + b`, where the compound assignment applies the target twice.                                 | 🟢  |     | ⚠️  |     |     |     |
| [no-shared-array-mutation](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-shared-array-mutation?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow using the result of `sort()` or `reverse()` on an array that someone else owns.                       | 🟠  |     | ⚠️  |     |     |     |
| [no-shared-fill-reference](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-shared-fill-reference?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow `Array#fill` with an object, array or instance, which shares one reference across every slot.         | 🟢  |     | ⚠️  |     |     |     |
| [no-silent-errors](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-silent-errors?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                     |          |       |      | Report catch blocks that do nothing, so an error is never silently swallowed.                                  | 🟢  | 💼  |     |     | 💡  |     |
| [no-single-promise-combinator](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-single-promise-combinator?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                             |          |       |      | Disallow Promise.all, any or race over an array literal of one element.                                        | 🟢  | 💼  |     |     |     |     |
| [no-stateful-global-regex](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-stateful-global-regex?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow regular expressions whose g or y flag state is misused.                                               | 🟢  |     | ⚠️  |     |     |     |
| [no-then-property](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-then-property?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                     |          |       |      | Disallow defining a then property, which makes a value look like a promise to await.                           | 🟢  | 💼  |     |     |     |     |
| [no-transposed-assignment-operator](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-transposed-assignment-operator?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                   |          |       |      | Disallow `=+`, `=-` and `=!`, transposed compound operators that assign instead of update.                     | 🟢  | 💼  |     |     | 💡  |     |
| [no-unbounded-cause-recursion](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-unbounded-cause-recursion?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                             | CWE-674  |       |      | Require a visited set or depth bound in a function that recurses down error.cause                              | 🟢  |     |     |     |     |     |
| [no-unclosed-spawn-log-fd](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-unclosed-spawn-log-fd?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     | CWE-775  |       |      | Disallow leaving open in the parent an fd opened for a child process stdio.                                    | 🟢  |     |     |     |     |     |
| [no-unhandled-promise](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-unhandled-promise?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                             | CWE-1024 |       |      | Disallow unhandled Promise rejections with LLM-optimized suggestions for proper async error handling.          | 🟢  |     |     |     | 💡  |     |
| [no-unsafe-type-narrowing](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-unsafe-type-narrowing?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Report double type assertions through unknown or any that bypass the type checker.                             | 🟢  |     |     |     | 💡  |     |
| [no-unthrown-error](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-unthrown-error?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                   |          |       |      | Disallow constructing an error without throwing it.                                                            | 🟢  | 💼  |     |     | 💡  |     |
| [no-void-result-use](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-void-result-use?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                 |          |       |      | Disallow using the result of a local function that never returns a value.                                      | 🟢  |     | ⚠️  |     |     |     |
| [no-write-only-collection](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-write-only-collection?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                     |          |       |      | Disallow a local array, Map or Set that is filled but never read.                                              | 🟢  |     | ⚠️  |     |     |     |
| [no-xor-as-power](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/no-xor-as-power?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                       |          |       |      | Disallow `^` between two decimal integer literals, where `**` was meant.                                       | 🟢  |     | ⚠️  |     |     |     |
| [prefer-await-to-callbacks](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/prefer-await-to-callbacks?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                   |          |       |      | Prefer `async`/`await` over Node-style `(err, data)` callbacks.                                                | 🟢  |     |     |     |     |     |
| [prefer-await-to-then](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/prefer-await-to-then?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                             |          |       |      | Prefer `await` to `.then()`, `.catch()` and `.finally()` inside functions.                                     | 🟢  |     |     |     |     |     |
| [prefer-catch](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/prefer-catch?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                                             |          |       |      | Prefer `.catch()` to the second argument of `.then()` for handling errors.                                     | 🟢  |     |     | 🔧  |     |     |
| [promise-executor-param-names](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/promise-executor-param-names?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                             |          |       |      | Enforce `resolve` and `reject` as the parameter names, in that order, of a `new Promise()` executor.           | 🟢  |     | ⚠️  |     |     |     |
| [require-join-separator](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/require-join-separator?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                         |          |       |      | Require the separator argument of `Array#join()`.                                                              | 🟢  |     | ⚠️  | 🔧  |     |     |
| [require-network-timeout](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/require-network-timeout?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Require timeout configuration for network requests. This rule is part of eslint-plugin-reliability and prov…   | 🟢  | 💼  |     |     | 💡  |     |
| [require-then-return](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/require-then-return?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                               |          |       |      | Require a `.then()` callback to return a value or throw on every path, so the next link of the chain gets one. | 🟢  |     | ⚠️  |     |     |     |
| [require-to-fixed-digits](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/require-to-fixed-digits?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                       |          |       |      | Require the digits argument of `Number#toFixed()`.                                                             | 🟢  |     | ⚠️  | 🔧  |     |     |
| [valid-promise-method-args](https://eslint.interlace.tools/docs/quality/plugin-reliability/rules/valid-promise-method-args?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability)                                   |          |       |      | Require the number of arguments a Promise static or instance method accepts.                                   | 🟢  |     | ⚠️  |     |     |     |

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
  <a href="https://eslint.interlace.tools/docs/quality/plugin-reliability?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability"><img src="https://eslint.interlace.tools/images/og-reliability.png" alt="ESLint Interlace Plugin" width="100%" /></a>
</p>

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-reliability?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-reliability" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="70" /></picture></a>
</p>
