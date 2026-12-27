---
title: no-unnecessary-polyfills
description: Disallow importing a polyfill for a feature every configured target already ships.
tags: ['maintainability', 'bundle-size']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-polyfills, polyfill, browserslist, targets, ESLint rule, oxlint

<!-- @rule-summary -->

`import assign from 'object-assign'` ships a copy of `Object.assign` to engines that already have it. With a `targets` option naming the engines you support, the rule reports an `import`, dynamic `import()` or `require()` of a well-known polyfill package whose feature every target already ships. With no `targets` it reports nothing.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                                     |
| **Auto-Fix** | None                                                                                                                                                                    |
| **Category** | Maintainability                                                                                                                                                         |
| **Same as**  | [`unicorn/no-unnecessary-polyfills`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-polyfills.md) (much narrower, see below) |

## Examples

With `{ targets: { chrome: '120', safari: '17', node: '20' } }`:

### ❌ Incorrect

```js
import assign from 'object-assign';
const finally_ = require('p-finally');
await import('globalthis');
```

### ✅ Correct

```js
Object.assign(target, source);
promise.finally(done);
globalThis.setTimeout(tick);
```

## Options

```json
{
  "targets": { "chrome": "120", "firefox": "115", "safari": "17", "node": "20" }
}
```

`targets` maps an engine (`chrome`, `edge`, `firefox`, `safari`, `node`) to its lowest supported version, as a dotted number (`'17.4'`) or a number. A polyfill is reported only when every target is known for that package and at or above the version that shipped the feature.

## What is not reported

- Any file when `targets` is missing or empty.
- A target engine the table has no data for (`opera`, `ios_saf`, ...), or a version that is not dotted digits (`latest`, `120-beta`).
- Any package not in the table: `object-assign`, `object.assign`, `array-includes`, `array.prototype.includes`, `p-finally`, `promise.prototype.finally`, `string.prototype.padstart` / `padend` / `replaceall`, `array.prototype.flat` / `flatmap` / `at`, `object.entries` / `values` / `fromentries`, `globalthis`, `@ungap/structured-clone`, `whatwg-fetch` (browsers only).
- A `require` that the file declares or receives as a parameter, `require?.()`, and calls with other than one argument.

## Known False Negatives

- The table is small and written from MDN's compatibility data by hand. It does **not** read `core-js-compat`, so `core-js/...` imports, `es6-symbol`, `promise-polyfill` and the many other packages unicorn recognises are not reported. Treat the versions as a starting point and check them before relying on a result.
- `targets` is the only source of engines: the rule does not read `browserslist`, `package.json#engines` or `.browserslistrc`.
- Subpath imports (`object-assign/index`), `export ... from`, and `import x = require('x')` are not examined.
- A partial or flagged implementation counts as not shipped; the table uses the first unflagged release.

## When Not To Use It

Leave `targets` unset, or turn the rule off, where the polyfill is deliberate, for example to pin behaviour across engines in a library.
