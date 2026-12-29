---
title: no-leaked-number-render
description: 'Disallow numbers (and, in React Native, strings) on the left of && in JSX'
tags: ['quality', 'react']
category: quality
autofix: suggestions
---

<!-- @rule-summary -->

A number on the left of && is rendered.
<!-- @/rule-summary -->

# no-leaked-number-render

> **Keywords:** react, jsx, conditional rendering, leaked value, react native

This rule is part of [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features).

## Quick Summary

| Aspect               | Details                                                      |
| -------------------- | ------------------------------------------------------------ |
| **Detects**          | a numeric or bigint operand left of `&&` in a JSX expression |
| **Auto-fix**         | Suggestion                                                   |
| **Type information** | Required                                                     |

## Rule Details

React renders `0`, `0n` and `NaN` as text, and React Native throws on text outside `<Text>`. The rule reads the TypeScript type of every operand left of `&&` inside a JSX expression container, and reports number and bigint types. In a file that imports or requires `react-native`, it reports strings too. It needs type information and does nothing without it.

## Examples

### ❌ Incorrect

```tsx
<div>{items.length && <List items={items} />}</div>
```

### ✅ Correct

```tsx
<div>{items.length > 0 && <List items={items} />}</div>
```

## Configuration Examples

```js
// eslint.config.js
import reactFeatures from 'eslint-plugin-react-features';

export default [
  {
    plugins: { 'react-features': reactFeatures },
    rules: { 'react-features/no-leaked-number-render': 'error' },
  },
];
```

## Options

This rule has no options.

## When Not To Use It

You do not run ESLint with type information.

## Known False Negatives

- A union type such as `number | undefined` is not reported.
- Only the operands left of the outermost `&&` are checked.
- A `react-native` require that appears after the JSX does not turn string checking on.

## Related Rules

- [`jsx-key`](./jsx-key.md)

## Further Reading

- [React: logical && operator](https://react.dev/learn/conditional-rendering#logical-and-operator-)
