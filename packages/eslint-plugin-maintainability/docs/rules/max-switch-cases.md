---
title: max-switch-cases
description: Limit the number of non-empty cases in a switch statement.
tags: ['maintainability', 'complexity']
category: quality
autofix: false
---

> **Keywords:** max-switch-cases, switch size, too many cases, lookup table, ESLint rule, oxlint

<!-- @rule-summary -->

A `switch` with dozens of non-empty cases is a lookup table written as code. Cases that only fall through to the next one, and `default`, are not counted. The default maximum is 30; set `max` to change it.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                     |
| **Auto-Fix** | None                                                                                       |
| **Category** | Maintainability                                                                            |
| **Same as**  | [`sonarjs/max-switch-cases`](https://sonarsource.github.io/rspec/#/rspec/S1479/javascript) |

## Examples

### ❌ Incorrect

```js
// with { max: 2 }
switch (kind) {
  case 'a':
    return 1;
  case 'b':
    return 2;
  case 'c':
    return 3;
}
```

### ✅ Correct

```js
const RESULT = { a: 1, b: 2, c: 3 };
return RESULT[kind];
```

## Options

| Option | Type        | Default | Meaning                                                |
| ------ | ----------- | ------- | ------------------------------------------------------ |
| `max`  | integer ≥ 0 | `30`    | Most non-empty `case` clauses allowed in one `switch`. |

## What is not reported

- Empty cases that fall through to the next case.
- The `default` clause.
- A `switch` at or under the limit.

## Known False Negatives

- Cases that each hide a long body are not weighed: the rule counts clauses, not their size.

## When Not To Use It

Turn it off if `sonarjs/max-switch-cases` already runs on the same files, or for generated code such as a parser's state machine.
