---
'eslint-plugin-browser-security': patch
---

`no-disabled-certificate-validation` now reports a `checkServerIdentity` whose only `return` of a value sits in a nested function: that value never reaches TLS, so every certificate is accepted.
