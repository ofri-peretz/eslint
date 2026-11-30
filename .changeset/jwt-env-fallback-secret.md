---
'eslint-plugin-jwt-security': patch
---

`no-hardcoded-secret` now reports a literal fallback reached through a same-file ternary (`process.env.S ? process.env.S : 'secret'`) or a default destructured from `process.env` (`const { JWT_SECRET = 'secret' } = process.env`). A secret imported from another file is still out of scope: a file that only exports the fallback has no JWT call to anchor on, and the rule never decides from the variable's name.
