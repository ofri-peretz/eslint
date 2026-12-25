---
title: no-redundant-truthiness-check
description: Disallow testing a variable again inside a branch where an enclosing condition already decided it.
tags: ['reliability', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-redundant-truthiness-check, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Inside the branch of `if (x)`, `x ? a : b` or `x && a`, a variable that the condition tested has a known truthiness. Testing it again (`if (x) { if (x) { … } }`, `if (x) { … !x … }`, `else { x || f() }`) cannot change the outcome: the inner check is dead logic or a copy-paste slip for a different variable. The rule reports only when the answer is certain: the variable is not assigned inside the branch or the condition, is not assigned from another function, and the repeated test is used as a condition (`!x`, the left of `&&` or `||`, an `if` or ternary test, or an operand of those). A literal `if (true)` or `if (false)` is reported too; `while (true)` and `for (;;)` are not.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                              |
| **Auto-Fix** | No                                                                                                  |
| **Category** | Reliability                                                                                         |
| **Same as**  | [`sonarjs/no-gratuitous-expressions`](https://sonarsource.github.io/rspec/#/rspec/S2589/javascript) |

## Examples

### ❌ Incorrect

```js
if (user) {
  if (user) {
  } // always true
}
if (!ready) {
  log(!ready); // always true
}
```

### ✅ Correct

```js
if (user) {
  user = reload();
  if (user) {
  }
}
return <div>{right && children}</div>; // a value, not a condition
```

## What is not reported

- A variable that is assigned inside the branch, inside the condition, or from a nested function.
- A value use such as `y && x` (JSX `{right && children}`), `return a || x`, or `x ?? y`.
- Member access (`a.b`), calls, and globals: only variables declared in the file are tracked.
- The `else` of `if (x && y)` and the `then` of `if (x || y)`, which decide nothing about either operand.
- Endless loops: `while (true)`, `for (;;)`.

## Options

This rule has no options.

## When Not To Use It

Turn it off if you keep a deliberate defensive re-check after a long block, in a codebase where the first check can be removed by a later edit. Prefer restructuring over the re-check. The rule is on as a warning in the recommended preset.

## Known False Negatives

- Only identifiers are tracked, not property paths (`if (a.b) { if (a.b) {} }`).
- Conditions such as `x === 1`, `typeof x` or `x > 0` do not feed the analysis.
- Loop tests (`while (x)`) are not treated as conditions.
