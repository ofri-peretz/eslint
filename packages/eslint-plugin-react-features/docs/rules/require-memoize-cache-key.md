---
title: require-memoize-cache-key
description: 'Require a cache key resolver when memoizing a multi-parameter function'
tags: ['quality', 'react']
category: quality
autofix: none
---

<!-- @rule-summary -->

memoize without a resolver ignores all but the first argument.
<!-- @/rule-summary -->

# require-memoize-cache-key

> **Keywords:** lodash, underscore, memoize, cache key

This rule is part of [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features).

## Quick Summary

| Aspect               | Details                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| **Detects**          | `memoize(fn)` where `fn` has two or more parameters or a rest parameter |
| **Auto-fix**         | No                                                                      |
| **Type information** | Not needed                                                              |

## Rule Details

lodash and underscore `memoize` use only the first argument as the cache key. The rule reports a call with no resolver (missing, `undefined`, `null` or `void`) when the function, written inline or bound once in the same file, takes two or more parameters or a rest parameter. The library is identified by its import or require.

## Examples

### ❌ Incorrect

```tsx
import memoize from 'lodash/memoize';
const price = memoize((id, currency) => lookup(id, currency));
```

### ✅ Correct

```tsx
import memoize from 'lodash/memoize';
const price = memoize(
  (id, currency) => lookup(id, currency),
  (id, currency) => `${id}:${currency}`,
);
```

## Configuration Examples

```js
// eslint.config.js
import reactFeatures from 'eslint-plugin-react-features';

export default [
  {
    plugins: { 'react-features': reactFeatures },
    rules: { 'react-features/require-memoize-cache-key': 'error' },
  },
];
```

## Options

This rule has no options.

## When Not To Use It

You do not use lodash or underscore.

## Known False Negatives

- A function imported from another file is not inspected.
- The quality of a resolver that is present is not judged.
- `lodash` used as an undeclared global, and `lodash/fp`, are not reported.

## Related Rules

- [`no-debounce-in-render`](./no-debounce-in-render.md)

## Further Reading

- [lodash memoize](https://lodash.com/docs/#memoize)
