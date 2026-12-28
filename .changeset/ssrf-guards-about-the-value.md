---
'eslint-plugin-node-security': patch
---

`no-ssrf` now accepts a guard only when it checks the value being requested, before the call, in the same function. It no longer reports a literal scheme and host followed only by `encodeURIComponent`-wrapped request values.
