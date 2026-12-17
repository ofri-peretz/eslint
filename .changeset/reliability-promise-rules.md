---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
---

feat(reliability): thirteen promise rules matching eslint-plugin-promise. In `recommended`: `require-then-return` (always-return), `no-nested-then` (no-nesting), `no-callback-in-promise`, `no-promise-in-callback`, `no-finally-callback-return` (no-return-in-finally), `promise-executor-param-names` (param-names) and `valid-promise-method-args` (valid-params) as warnings, and `no-new-promise-static` (no-new-statics) as an error. Exported but off by default: `no-new-promise` (avoid-new), `no-nonstandard-promise-method` (spec-only), `prefer-await-to-callbacks`, `prefer-await-to-then` and `prefer-catch`.
