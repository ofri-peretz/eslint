---
title: no-debounce-in-render
description: 'Disallow creating a debounced or throttled function on every render'
tags: ['quality', 'react']
category: quality
autofix: none
---

<!-- @rule-summary -->

debounce or throttle recreated on every render.
<!-- @/rule-summary -->

# no-debounce-in-render

> **Keywords:** react, hooks, debounce, throttle, render

This rule is part of [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features).

## Quick Summary

| Aspect               | Details                                                                         |
| -------------------- | ------------------------------------------------------------------------------- |
| **Detects**          | lodash `debounce`/`throttle` in a component body, custom hook or class `render` |
| **Auto-fix**         | No                                                                              |
| **Type information** | Not needed                                                                      |

## Rule Details

A debounced function holds its timer. Creating it during render gives each render a new timer, so calls are never coalesced. `useMemo`, `useCallback`, a `useRef` initialiser and lazy initialisation of a ref are accepted.

## Examples

### ❌ Incorrect

```tsx
import debounce from 'lodash/debounce';
function Search() {
  const onChange = debounce(query, 300);
  return <input onChange={onChange} />;
}
```

### ✅ Correct

```tsx
import debounce from 'lodash/debounce';
function Search() {
  const onChange = useMemo(() => debounce(query, 300), []);
  return <input onChange={onChange} />;
}
```

## Configuration Examples

```js
// eslint.config.js
import reactFeatures from 'eslint-plugin-react-features';

export default [
  {
    plugins: { 'react-features': reactFeatures },
    rules: { 'react-features/no-debounce-in-render': 'error' },
  },
];
```

## Options

This rule has no options.

## When Not To Use It

You do not use lodash or underscore.

## Known False Negatives

- Only lodash, lodash-es and underscore are recognised, not other debounce libraries or a local implementation.
- A debounce built in a helper that the component calls is not followed.

## Related Rules

- [`require-memoize-cache-key`](./require-memoize-cache-key.md)

## Further Reading

- [React: useMemo](https://react.dev/reference/react/useMemo)
