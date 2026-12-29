---
title: no-generated-jsx-key
description: 'Disallow JSX keys generated during render'
tags: ['quality', 'react']
category: quality
autofix: none
---

<!-- @rule-summary -->

A JSX key generated during render.
<!-- @/rule-summary -->

# no-generated-jsx-key

> **Keywords:** react, jsx, key, Math.random, Date.now

This rule is part of [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features).

## Quick Summary

| Aspect               | Details                                          |
| -------------------- | ------------------------------------------------ |
| **Detects**          | `key` built from `Math.random()` or `Date.now()` |
| **Auto-fix**         | No                                               |
| **Type information** | Not needed                                       |

## Rule Details

React matches elements across renders by key. A key that is new each time remounts the element, losing its state and DOM. The rule reports the call itself, a template or `+` chain containing it, and `toString()` / `String()` of it.

## Examples

### ❌ Incorrect

```tsx
{
  items.map((item) => <Row key={Math.random()} item={item} />);
}
```

### ✅ Correct

```tsx
{
  items.map((item) => <Row key={item.id} item={item} />);
}
```

## Configuration Examples

```js
// eslint.config.js
import reactFeatures from 'eslint-plugin-react-features';

export default [
  {
    plugins: { 'react-features': reactFeatures },
    rules: { 'react-features/no-generated-jsx-key': 'error' },
  },
];
```

## Options

This rule has no options.

## When Not To Use It

You deliberately remount an element on every render; write that with an inline disable and a reason.

## Known False Negatives

- A generated value held in a variable first is not followed.
- Other generators (`crypto.randomUUID()`, `uuid()`, `nanoid()`) are not reported.
- A generated value wrapped in another call, such as `Math.random().toString(36).slice(2)`, is not reported.
- `React.createElement` props are not checked.

## Related Rules

- [`jsx-key`](./jsx-key.md)

## Further Reading

- [React: rules of keys](https://react.dev/learn/rendering-lists#rules-of-keys)
