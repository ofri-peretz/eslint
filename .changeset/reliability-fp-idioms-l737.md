---
'eslint-plugin-reliability': patch
---

`no-always-zero-arithmetic` no longer reports `x * 0 === 0` used as a finite-number check. `no-array-push-result` no longer reports a push returned from a forEach-style callback or compared against a length.
