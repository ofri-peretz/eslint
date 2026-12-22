---
title: no-overwritten-element
description: Disallow writing the same element or key twice in a row, which loses the first write.
tags: ['reliability', 'correctness', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-overwritten-element, overwritten element, array index, map set, duplicate assignment, copy-paste, ESLint rule, oxlint

<!-- @rule-summary -->

`a[i] = x; a[i] = y;` writes the same slot twice; the first value is lost before anything reads it. Usually one key was meant to differ (`a[i + 1]`), a copy-paste slip that survives review because both lines look right.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| **Severity** | High (a write that is silently lost)                                                                       |
| **Auto-Fix** | None: the right rewrite depends on intent                                                                  |
| **Category** | Reliability                                                                                                |
| **Same as**  | [`sonarjs/no-element-overwrite`](https://sonarsource.github.io/rspec/#/rspec/?search=no-element-overwrite) |

## Examples

### ❌ Incorrect

```js
point[0] = x;
point[0] = y; // meant point[1]

headers.set('accept', 'application/json');
headers.set('accept', 'text/html');
```

### ✅ Correct

```js
point[0] = x;
point[1] = y;

counts[key] = 0;
counts[key] = counts[key] + 1; // reads the first write
```

## What is not reported

- Writes with any other statement between them.
- Targets whose key holds a call or an expression (`a[next()]`, `a[i + 1]`), which can differ between the two writes.
- A first write whose value changes state (`a[i] = i++`).
- A second write whose value reads the same object.
- Writes of two different values where the setter acts on each one:
  - `el.style.display = 'none'; el.style.display = 'block';` (forces a reflow)
  - `location.hash = '-'; location.hash = 'x';` (forces `hashchange`)
  - `ctx.fillStyle = '#000'; ctx.fillStyle = css;` (canvas ignores an invalid `css` and keeps `#000`; also `strokeStyle`, and only when the second value is not a literal)

## Known False Negatives

Two different values written to any `el.style.*` property are skipped, not only the ones that force a reflow, so `el.style.color = 'red'; el.style.color = 'blue';` is missed. A real lost write to a plain data object is missed when its path looks like one of the setters above (`theme.style.color`, `location.hash`, or any `fillStyle` / `strokeStyle`).

## When Not To Use It

Turn it off if `sonarjs/no-element-overwrite` already runs on the same files.
