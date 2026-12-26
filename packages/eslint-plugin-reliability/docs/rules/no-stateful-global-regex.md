---
title: no-stateful-global-regex
description: Disallow regular expressions whose g or y flag state is misused.
tags: ['reliability', 'regex']
category: quality
autofix: false
---

> **Keywords:** no-stateful-global-regex, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A regular expression with the `g` or `y` flag remembers where its last match ended in `lastIndex`, and the next `test()` or `exec()` starts there. The rule reports three misuses: `g` together with `y` (the sticky flag already pins every match to `lastIndex`); `while (/re/g.exec(s))`, which builds a new regular expression on every iteration so the loop never ends when the pattern matches; and one `g` regular expression held in a variable and run with `test` or `exec` on two or more different inputs, where a later input is searched from the middle after a match.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                   |
| **Auto-Fix** | No                                                                                       |
| **Category** | Reliability                                                                              |
| **Same as**  | [`sonarjs/stateful-regex`](https://sonarsource.github.io/rspec/#/rspec/S6351/javascript) |

## Examples

### ❌ Incorrect

```js
/foo/gy;
while (/foo/g.exec(input)) {}
const re = /foo/g;
re.test(a);
re.test(b);
```

### ✅ Correct

```js
const re = /foo/g;
let m;
while ((m = re.exec(input))) {}

const re2 = /foo/g;
re2.test(a);
re2.lastIndex = 0;
re2.test(b);
```

## What is not reported

- A `g` regular expression run to the end in a loop condition on a variable: `exec` returns `null` and resets `lastIndex`.
- A variable whose `lastIndex` the file assigns, or that is reset by running it on the empty string.
- A `g` regular expression used on a single input, or with `replace`, `matchAll` or `match`.
- A `RegExp` that the file declares itself.

## Options

This rule has no options.

## When Not To Use It

Turn it off for a module that deliberately keeps one global regular expression as a tokenizer and manages `lastIndex` through a helper in another file. The rule is on as a warning in the recommended preset.

## Known False Negatives

- A `g` regular expression stored on a property (`this.re`) or passed to another function is not tracked.
- Inputs are compared by source text: the same value reached through two different expressions counts as two inputs.
