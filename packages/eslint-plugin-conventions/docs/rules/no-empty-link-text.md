---
title: no-empty-link-text
description: Disallow empty link text in Markdown
tags: ['quality', 'accessibility', 'markdown']
category: quality
autofix: false
---

<!-- @rule-summary -->

Disallow empty link text in Markdown
<!-- @/rule-summary -->

## Rule Details

Reports a Markdown link, inline or reference style, whose label has nothing to read: nothing, spaces, `&nbsp;`, a blank code span, or only images with blank alt text. A link containing raw HTML is left alone. Needs `@eslint/markdown` (`language: 'markdown/gfm'` or `'markdown/commonmark'`). Parity with `unicorn/no-empty-link-text`.

## Examples

### ❌ Incorrect

```md
[](./install.md)

[![](./badge.svg)](https://example.com/build)
```

### ✅ Correct

```md
[Install guide](./install.md)

[![Build status](./badge.svg)](https://example.com/build)
```

## Options

This rule has no options.

## When Not To Use It

Markdown whose links are filled in by a generator after linting.

## Known False Negatives

- Raw HTML anchors (`<a href="/"></a>`).
- Links that contain any HTML, even an empty element.
- Invisible characters that are not white space, such as a zero-width space.
