---
title: no-unguarded-mutation-in-updated-hook
description: 'Disallow unguarded reactive state mutation in Vue updated hooks'
tags: ['quality', 'vue']
category: quality
autofix: none
---

<!-- @rule-summary -->

Unguarded state change in a Vue updated hook.
<!-- @/rule-summary -->

# no-unguarded-mutation-in-updated-hook

> **Keywords:** vue, onUpdated, updated, ref, reactive, update loop

This rule is part of [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features).

## Quick Summary

| Aspect               | Details                                                                  |
| -------------------- | ------------------------------------------------------------------------ |
| **Detects**          | a changing write to a `ref` or `reactive` inside `onUpdated` / `updated` |
| **Auto-fix**         | No                                                                       |
| **Type information** | Not needed                                                               |

## Rule Details

Changing reactive state after an update triggers another update. The rule reports increments, compound assignments and assignments whose value differs on each run (self-reference, `Date.now()`, `Math.random()`, `performance.now()`), unless a condition or an earlier early exit guards them.

## Examples

### ❌ Incorrect

```tsx
import { ref, onUpdated } from 'vue';
const renders = ref(0);
onUpdated(() => {
  renders.value++;
});
```

### ✅ Correct

```tsx
import { ref, onUpdated } from 'vue';
const renders = ref(0);
onUpdated(() => {
  if (renders.value < 3) renders.value++;
});
```

## Configuration Examples

```js
// eslint.config.js
import reactFeatures from 'eslint-plugin-react-features';

export default [
  {
    plugins: { 'react-features': reactFeatures },
    rules: { 'react-features/no-unguarded-mutation-in-updated-hook': 'error' },
  },
];
```

## Options

This rule has no options.

## When Not To Use It

You do not use Vue.

## Known False Negatives

- Options API state written through `this` is not tracked.
- Only `ref(...)` and `reactive(...)` declared in the same file and written one level deep are tracked.
- Array mutators such as `push` are not reported.
- Any surrounding condition counts as a guard.
- Auto-imported `onUpdated` / `ref` (Nuxt) are not recognised.

## Related Rules

- [`no-state-set-during-render`](./no-state-set-during-render.md)

## Further Reading

- [Vue: onUpdated](https://vuejs.org/api/composition-api-lifecycle.html#onupdated)
