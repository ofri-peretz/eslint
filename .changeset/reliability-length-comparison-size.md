---
'eslint-plugin-reliability': patch
---

fix(reliability): `no-impossible-length-comparison` reports `.size` only on a Map or Set, and skips comparisons guarded by a `typeof x === 'number'` or `Number.isInteger` check
