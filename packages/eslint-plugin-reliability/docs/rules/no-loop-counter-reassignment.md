---
title: no-loop-counter-reassignment
description: Disallow assigning a `for` loop's counter inside the loop body.
tags: ['reliability', 'loops', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-loop-counter-reassignment, loop counter, for loop, reassignment, ESLint rule, oxlint

<!-- @rule-summary -->

A `for` loop's update clause says how its counter moves. Setting the counter with `=` inside the body overrides that, so items get skipped or repeated, and a reader of the header no longer knows how the loop runs. The rule reports `counter = …` inside the body of the loop that owns the counter, and a nested loop's update clause that also steps an outer counter.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                         |
| **Auto-Fix** | No                                                                                             |
| **Category** | Reliability                                                                                    |
| **Same as**  | [`sonarjs/updated-loop-counter`](https://sonarsource.github.io/rspec/#/rspec/S2310/javascript) |

## Examples

### ❌ Incorrect

```js
for (let i = 0; i < names.length; i++) {
  if (!names[i]) i = names.length; // ends the loop by hand
}

for (let i = 0; i < 10; i++) {
  for (let j = 0; j < 5; j++, i++) {} // inner loop steps the outer counter
}
```

### ✅ Correct

```js
for (let i = 0; i < names.length; i++) {
  if (!names[i]) break;
}

for (let i = 0; i < items.length; i++) {
  if (items[i] === ESCAPE) i++; // deliberate skip-ahead
}

for (let i = 0; i < items.length; i++) {
  if (remove(items[i])) {
    items.splice(i, 1);
    i = i - 1; // compensates for the removed element
  }
}
```

## What is not reported

- Step-ahead writes in the body: `i++`, `--i`, `i += n`, `i -= n`. They read as a deliberate skip.
- `i = …` as the statement right after a `.splice(…)` call in the same block, which re-checks the shifted index.
- `for…of` and `for…in` variables, which the iterator drives.
- Writes inside a function nested in the loop, and writes after the loop ends.
- Writes to a different variable with the counter's name, such as a nested `for (let i = …)`.
- Other variables declared in the header but not stepped by its update clause.

## Options

This rule has no options.

## Known False Negatives

- A counter written through a destructuring pattern (`[i] = …`) is not checked.
- A splice that sits in an `if` above the assignment does not count as "right before", so the assignment is reported even when only the spliced branch needs it.

## When Not To Use It

Turn it off if `sonarjs/updated-loop-counter` already runs on the same files.
