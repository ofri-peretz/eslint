---
'eslint-plugin-reliability': patch
---

`no-unhandled-promise` no longer reports `void promise()`, and `no-callback-in-promise` allows `.catch(next)` when `next` is a parameter of the enclosing function.

To report `void` calls again, set `{ ignoreVoidExpressions: false }` on `no-unhandled-promise`.
