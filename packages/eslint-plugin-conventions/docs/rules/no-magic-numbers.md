---
title: no-magic-numbers
description: 'Disallow magic numbers (numeric literals without a named constant)'
tags: ['quality', 'conventions']
category: quality
autofix: suggestions
---

> Disallow numeric literals whose meaning is not carried by a named constant

<!-- @rule-summary -->

Disallow magic numbers (numeric literals without a named constant)
<!-- @/rule-summary -->

## Rule Details

`if (retries > 3)` makes the reader reverse-engineer what `3` means;
`if (retries > MAX_RETRIES)` does not. The rule reports numeric literals used
directly in logic and offers a suggestion to extract a named constant.

Structural, allowlisted exceptions keep the rule quiet where a bare number IS
the clearest spelling: `0`, `1`, `-1`, `2` (indexing, off-by-one arithmetic,
parity), and any literal that initialises a named variable (`const retries =
3`, `const WINDOW_MS = 60 * 1000`) — the name carries the meaning. A numeric
object key (`{ 404: 'Not found' }`) is not reported either.

Each further exemption has an option:

| Option                     | Default | Exempts                                                       |
| -------------------------- | ------- | ------------------------------------------------------------- |
| `ignore`                   | `[]`    | These numbers; `-42` is matched as written (`ignore: [-42]`)  |
| `ignoreArrayIndexes`       | `true`  | An integer index: `items[42]`                                 |
| `detectObjects`            | `false` | When `true`, object values (`{ timeout: 5000 }`) are reported |
| `ignoreLoopBounds`         | `true`  | A `for` loop's init, test and update: `i < 42`                |
| `ignoreLengthComparisons`  | `true`  | An equality with a `.length`: `xs.length === 42`              |
| `ignoreDefaultValues`      | `true`  | A default value: `(x = 42) => x`                              |
| `ignoreEnums`              | `true`  | An enum member's value: `enum E { A = 42 }`                   |
| `ignoreBitwiseExpressions` | `false` | When `true`, an operand of `&`, `\|`, `^`, `<<`, `>>`, `>>>`  |
| `ignoreNumericArrays`      | `true`  | A data array of two or more numbers: `[42, 43]`               |
| `namedConstArithmetic`     | `true`  | Arithmetic of literals that initialises a named variable      |

## Examples

### ❌ Incorrect

```js
setTimeout(poll, 5000);
if (attempts > 3) giveUp();
```

### ✅ Correct

```js
const TIMEOUT_MS = 5000;
const MAX_RETRIES = 3;

setTimeout(poll, TIMEOUT_MS);
if (attempts > MAX_RETRIES) giveUp();

const first = items[0]; // structural allowlist: 0, 1, -1, 2
```

## Configuration Examples

### Basic Usage

```js
// eslint.config.js
{
  rules: {
    'conventions/no-magic-numbers': 'warn',
  },
}
```

### With options

```js
{
  rules: {
    'conventions/no-magic-numbers': [
      'warn',
      { ignore: [100], detectObjects: true, ignoreBitwiseExpressions: true },
    ],
  },
}
```

### Array flat depth

`flatDepth: true` also reports a depth other than `1` in `.flat(n)`, even when `n` is in `ignore` (same as `unicorn/no-magic-array-flat-depth`):

```js
{ rules: { 'conventions/no-magic-numbers': ['warn', { flatDepth: true }] } }
```

## When Not To Use It

Test files and fixtures, where literal values are the point. Scope the rule to
production source in your config rather than disabling it globally.
