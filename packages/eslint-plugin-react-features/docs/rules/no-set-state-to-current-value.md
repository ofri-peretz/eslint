---
title: no-set-state-to-current-value
description: 'Disallow passing a state variable back to its own useState setter'
tags: ['quality', 'react']
category: quality
autofix: none
---

<!-- @rule-summary -->

A setter receives its own state variable.
<!-- @/rule-summary -->

# no-set-state-to-current-value

> **Keywords:** react, hooks, useState, no-op update

This rule is part of [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features).

## Quick Summary

| Aspect               | Details                                                         |
| -------------------- | --------------------------------------------------------------- |
| **Detects**          | `setValue(value)` for `const [value, setValue] = useState(...)` |
| **Auto-fix**         | No                                                              |
| **Type information** | Not needed                                                      |

## Rule Details

React bails out when the new state equals the current one, so the call does nothing. It is usually a typo for another variable.

## Examples

### ❌ Incorrect

```tsx
const [name, setName] = useState('');
const onChange = (next) => setName(name);
```

### ✅ Correct

```tsx
const [name, setName] = useState('');
const onChange = (next) => setName(next);
```

## Configuration Examples

```js
// eslint.config.js
import reactFeatures from 'eslint-plugin-react-features';

export default [
  {
    plugins: { 'react-features': reactFeatures },
    rules: { 'react-features/no-set-state-to-current-value': 'error' },
  },
];
```

## Options

This rule has no options.

## When Not To Use It

Never; the call has no effect.

## Known False Negatives

- An updater that returns its argument (`setName((n) => n)`) is not reported.
- A copy of the state in another variable is not followed.
- State from `useReducer` or a custom hook is not tracked.
- A call written above the declaration is not reported.

## Related Rules

- [`no-state-set-during-render`](./no-state-set-during-render.md)

## Further Reading

- [React: set functions](https://react.dev/reference/react/useState#setstate)
