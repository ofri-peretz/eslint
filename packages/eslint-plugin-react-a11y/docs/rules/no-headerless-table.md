---
title: no-headerless-table
description: Require data tables to have a header row or column
tags: ['accessibility', 'a11y', 'react', 'jsx']
category: accessibility
autofix: false
---

> **WCAG:** [WCAG 1.3.1 Info and Relationships (Level A)](https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships.html)

<!-- @rule-summary -->

Require data tables to have a header row or column
<!-- @/rule-summary -->

## Rule Details

Reports a `<table>` with no row made only of `<th>` cells and no column that is `<th>` in every row. Spans written `colSpan` / `rowSpan` are honoured. Tables that are hidden, presentational, or not fully written in the file (a component, expression or spread supplies content) are skipped. Parity with `sonarjs/table-header`.

## Examples

### ❌ Incorrect

```tsx
<table>
  <tbody>
    <tr>
      <td>Ada</td>
      <td>36</td>
    </tr>
  </tbody>
</table>
```

### ✅ Correct

```tsx
<table>
  <thead>
    <tr>
      <th>Name</th>
      <th>Age</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Ada</td>
      <td>36</td>
    </tr>
  </tbody>
</table>
```

## Options

This rule has no options.

## When Not To Use It

HTML e-mail templates that use tables for layout without saying `role="presentation"`.

## Known False Negatives

- Any table whose rows come from `.map()`, a component or `props.children`.
- The lowercase `colspan` / `rowspan` attributes are not read.
- Hiding done by a CSS class.
