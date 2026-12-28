---
title: require-readonly-props
description: 'Require function component props to be typed read-only'
tags: ['quality', 'react']
category: quality
autofix: suggestions
---

<!-- @rule-summary -->

Component props are typed as writable.
<!-- @/rule-summary -->

# require-readonly-props

> **Keywords:** react, typescript, props, readonly, immutability

This rule is part of [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features).

## Quick Summary

| Aspect               | Details                                                                     |
| -------------------- | --------------------------------------------------------------------------- |
| **Detects**          | a JSX-returning function declaration whose props type has a writable member |
| **Auto-fix**         | Suggestion                                                                  |
| **Type information** | Required                                                                    |

## Rule Details

React forbids writing to props, so the type should say it too. The rule checks function declarations with a capitalised name, one annotated parameter and a JSX return. `Readonly<Props>`, `readonly` members and read-only mapped types pass. It needs type information and does nothing without it.

## Examples

### ❌ Incorrect

```tsx
interface Props {
  name: string;
}
function Hello(props: Props) {
  return <p>{props.name}</p>;
}
```

### ✅ Correct

```tsx
interface Props {
  name: string;
}
function Hello(props: Readonly<Props>) {
  return <p>{props.name}</p>;
}
```

## Configuration Examples

```js
// eslint.config.js
import reactFeatures from 'eslint-plugin-react-features';

export default [
  {
    plugins: { 'react-features': reactFeatures },
    rules: { 'react-features/require-readonly-props': 'error' },
  },
];
```

## Options

This rule has no options.

## When Not To Use It

Your team does not want to mark props read-only in types.

## Known False Negatives

- Arrow and function-expression components are not checked.
- Intersections, including `PropsWithChildren<P>`, and unions are not checked.
- A component that returns JSX only through a ternary or `&&` is not recognised.

## Related Rules

- [`no-leaked-number-render`](./no-leaked-number-render.md)

## Further Reading

- [React: passing props](https://react.dev/learn/passing-props-to-a-component)
