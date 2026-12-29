---
title: no-state-set-during-render
description: 'Disallow calling a useState setter unconditionally during render'
tags: ['quality', 'react']
category: quality
autofix: none
---

<!-- @rule-summary -->

A state setter runs on every render.
<!-- @/rule-summary -->

# no-state-set-during-render

> **Keywords:** react, hooks, useState, infinite loop

This rule is part of [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features).

## Quick Summary

| Aspect               | Details                                                               |
| -------------------- | --------------------------------------------------------------------- |
| **Detects**          | a `useState` setter called in a component body with no `if` around it |
| **Auto-fix**         | No                                                                    |
| **Type information** | Not needed                                                            |

## Rule Details

Setting state during render schedules another render, and React stops with "Too many re-renders". The rule reports a one-argument call to a `useState` setter made directly in the component that declared it, unless an `if` surrounds it.

## Examples

### ❌ Incorrect

```tsx
function Counter() {
  const [count, setCount] = useState(0);
  setCount(count + 1);
  return <p>{count}</p>;
}
```

### ✅ Correct

```tsx
function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

## Configuration Examples

```js
// eslint.config.js
import reactFeatures from 'eslint-plugin-react-features';

export default [
  {
    plugins: { 'react-features': reactFeatures },
    rules: { 'react-features/no-state-set-during-render': 'error' },
  },
];
```

## Options

This rule has no options.

## When Not To Use It

Never; this is a runtime error in React.

## Known False Negatives

- Setters from `useReducer` or a custom hook are not tracked.
- `useState()` with no initial value is not tracked.
- A ternary or `&&` around the call is not accepted as a condition, and any `if` is, whatever it tests.
- A setter passed to a helper that the body calls is not followed.

## Related Rules

- [`no-set-state-to-current-value`](./no-set-state-to-current-value.md)

## Further Reading

- [React: too many re-renders](https://react.dev/reference/react/useState#im-getting-an-error-too-many-re-renders)
