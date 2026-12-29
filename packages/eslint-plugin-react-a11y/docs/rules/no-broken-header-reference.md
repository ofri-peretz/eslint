---
title: no-broken-header-reference
description: Disallow headers attributes that do not point at a header of the cell
tags: ['accessibility', 'a11y', 'react', 'jsx']
category: accessibility
autofix: false
---

> **WCAG:** [WCAG 1.3.1 Info and Relationships (Level A)](https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships.html)

<!-- @rule-summary -->

Disallow headers attributes that do not point at a header of the cell
<!-- @/rule-summary -->

## Rule Details

Every id in the `headers` attribute of a `<td>` or `<th>` must be the `id` of a `<th>` in the same table that shares a row or a column with that cell. Spans are honoured. Parity with `sonarjs/table-header-reference`.

## Examples

### ❌ Incorrect

```tsx
<table>
  <tr>
    <th id="name">Name</th>
    <th id="age">Age</th>
  </tr>
  <tr>
    <td headers="age">Ada</td>
    <td headers="nmae">36</td>
  </tr>
</table>
```

### ✅ Correct

```tsx
<table>
  <tr>
    <th id="name">Name</th>
    <th id="age">Age</th>
  </tr>
  <tr>
    <td headers="name">Ada</td>
    <td headers="age">36</td>
  </tr>
</table>
```

## Options

This rule has no options.

## When Not To Use It

There is no good case for a reference that points nowhere; disable per file if your tables are generated.

## Known False Negatives

- Tables with rows or cells the file does not show.
- `headers` or a span held in a variable.
- A missing id when another `<th>` has a dynamic `id`, and any table whose `<th>` spreads props.
