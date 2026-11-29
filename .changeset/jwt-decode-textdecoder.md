---
'eslint-plugin-jwt-security': patch
---

fix(jwt-security): no-decode-without-verify ignores TextDecoder.decode, including an inline `new util.TextDecoder().decode(bytes)` whose constructor is reached through a non-JWT module.
