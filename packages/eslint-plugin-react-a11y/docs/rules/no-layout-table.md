---
title: no-layout-table
description: Disallow tables used for layout
tags: ['accessibility', 'a11y', 'react', 'jsx']
category: accessibility
autofix: false
---

> **WCAG:** [WCAG 1.3.1 Info and Relationships (Level A)](https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships.html)

<!-- @rule-summary -->

Disallow tables used for layout
<!-- @/rule-summary -->

## Rule Details

Reports a `<table>` with `role="presentation"` or `role="none"` (any case). The role says the table carries no data, so CSS should do the layout. Parity with `sonarjs/no-table-as-layout`.

## Examples

### ❌ Incorrect

```tsx
<table role="presentation">
  <tr>
    <td>
      <Sidebar />
    </td>
    <td>
      <Main />
    </td>
  </tr>
</table>
```

### ✅ Correct

```tsx
<div className="grid grid-cols-2">
  <Sidebar />
  <Main />
</div>
```

## Options

This rule has no options.

## When Not To Use It

HTML e-mail templates, where tables are the only layout clients support. Turn the rule off for those files.

## Known False Negatives

- A layout table with no presentational role.
- A role the file cannot know (`role={role}`) and components that render a table.
