---
'eslint-plugin-express-security': minor
---

Add `no-session-cookies-on-static-assets` (session middleware mounted before the static file middleware) and `session-regeneration` (identity stored on `req.session` without `regenerate()`).
