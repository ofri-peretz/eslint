---
title: no-double-promise-settle
description: Disallow settling a promise twice inside its executor.
tags: ['reliability', 'async', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-double-promise-settle, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Once `resolve` or `reject` has run, every later call is a silent no-op. A second call on a path that falls through usually means a missing `return` after an early settle. The rule reports the second call in an inline `new Promise((resolve, reject) => ...)` executor.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                |
| **Auto-Fix** | No                                                                                                    |
| **Category** | Reliability                                                                                           |
| **Same as**  | [`unicorn/no-multiple-promise-resolver-calls`](https://github.com/sindresorhus/eslint-plugin-unicorn) |

## Examples

### ❌ Incorrect

```js
new Promise((resolve, reject) => {
  if (failed) reject(err);
  resolve(value);
});
```

### ✅ Correct

```js
new Promise((resolve, reject) => {
  if (failed) return reject(err);
  resolve(value);
});
```

## Behaviour

The rule follows every path through the executor, not only the straight line. A resolver call is reported when some path can reach it after another resolver call:

- `if` without `else`, nested `if`, and an `else` that returns while the `if` branch falls through.
- Loops: a settle inside a loop body meets itself on the next iteration (`for (const x of xs) resolve(x)` is reported; `resolve(x); return;` or `break` is not). `break`, `continue` and labels are followed.
- `switch` fall-through, and a settle in a `case` followed by code after the `switch`.
- `try`/`finally`: the `finally` block runs after the `try` body. A `catch` block counts as reached after a settle when something that can throw follows the settle inside the `try` (a call, `new`, property read, `import()`, `await`, `yield`, `throw`). A `try` that ends right after the settle does not report its `catch`.
- Callbacks nested in the executor (`fn((err, value) => { ... })`) are checked on their own, each starting unsettled.
- Settles inside `a && resolve()`, `a ? resolve() : reject()`, `await resolve()`, `void resolve()` and optional calls (`resolve?.()`).

Conditions on the same plain flag are matched: `if (err) reject(err); if (!err) resolve(v);` is not reported, nor is `if (err) reject(err); if (err) return; resolve(v);`. Only a bare identifier or its `!` negation counts, and only if the name is never assigned or declared inside the function (parameters of a callback qualify).

This is wider than earlier versions, which stopped at straight-line `if` and did not follow loops, `try`, `switch` or callbacks. Code that was clean before can now report.

## What is not reported

- Calls in exclusive branches, or after a `return` or `throw`.
- A resolver that is reassigned.
- An executor passed by reference (`new Promise(run)`).
- A settle in a callback that runs later (`setTimeout(() => resolve())`) is not ordered against the executor body; each function is checked alone.

## Options

This rule has no options.

## Known False Negatives

- Conditions other than a plain flag or its negation (`err.code`, `a && b`, `x === 1`) are not correlated, so two mutually exclusive tests of those are reported.
- Order between the executor body and a callback it registers is not modelled.

## When Not To Use It

Turn it off if `unicorn/no-multiple-promise-resolver-calls` already runs on the same files.
