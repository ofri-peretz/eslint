---
'eslint-plugin-maintainability': minor
'eslint-plugin-conventions': minor
---

Add five rules from the quality gap, each in `recommended` at `warn`:

- `maintainability/prefer-direct-boolean-return`: return the condition instead of `if (c) return true; return false;`.
- `maintainability/no-redundant-jump`: a `return;` or `continue;` that is already the last statement.
- `maintainability/no-negated-comparison`: `!(a === b)` where a direct operator exists.
- `conventions/no-blanket-eslint-disable`: an `eslint-disable` comment that names no rule (ESLint only).
- `conventions/no-empty-file`: a source file with no code.
