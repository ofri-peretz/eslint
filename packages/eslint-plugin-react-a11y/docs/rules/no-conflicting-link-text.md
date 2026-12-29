---
title: no-conflicting-link-text
description: Disallow sibling links that read the same but go to different places
tags: ['accessibility', 'a11y', 'react', 'jsx']
category: accessibility
autofix: false
---

> **WCAG:** [WCAG 2.4.4 Link Purpose (In Context) (Level A)](https://www.w3.org/WAI/WCAG21/Understanding/link-purpose-in-context.html)

<!-- @rule-summary -->

Disallow sibling links that read the same but go to different places
<!-- @/rule-summary -->

## Rule Details

Compares `<a>` elements under the same JSX parent (through `.map()`, conditionals and arrays), or in the same function when they have no parent element. The accessible name is `aria-labelledby`, else `aria-label`, else the text, else `title`, ignoring case and extra spaces. `http` and `https` are the same destination; an in-page fragment is ignored, a `#/` or `#!` route is not. Links that cannot render together (ternary branches, `if`/`else`, early returns, `switch` cases) and hidden links are not compared. Parity with `sonarjs/links-identical-texts-different-targets`.

## Examples

### ❌ Incorrect

```tsx
<ul>
  <a href="/pricing/basic">View plans</a>
  <a href="/pricing/pro">View plans</a>
</ul>
```

### ✅ Correct

```tsx
<ul>
  <a href="/pricing/basic">View basic plans</a>
  <a href="/pricing/pro">View pro plans</a>
</ul>
```

## Options

This rule has no options.

## When Not To Use It

Lists where the surrounding text tells the links apart and each link has its own parent are already ignored; no other case is expected.

## Known False Negatives

- Text, `href` or labels held in variables, and links with a spread.
- Links under different parent elements, or pushed into an array and rendered later.
- `switch` cases that fall through.
- Custom link components such as `<Link>`.
