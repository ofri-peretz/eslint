---
'eslint-plugin-express-security': patch
---

fix: `require-route-authentication` no longer reports routes behind an inline `app.use((req, res, next) => ...)` guard. An arrow or function middleware that passes its request parameter to an auth-shaped callee (`validateSessionMiddleware(req, res, next)`) now counts as router-wide authentication, decided by the request binding reaching the guard call. A call that does not receive the request does not count.
