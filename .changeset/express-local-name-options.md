---
'eslint-plugin-express-security': minor
---

feat: four rules let you replace the local names they read

A project that calls its request `r` or its app `web` got no report and could not change that. Each list is now an option that replaces the default, and the defaults are unchanged: `appReceiverNames` on `no-exposed-debug-endpoints`, `requestNames` on `no-idor-resource-access`, `responseNames` on `no-missing-security-headers`, and both `requestNames` and `responseNames` on `no-user-controlled-redirect`.

`no-idor-resource-access` also follows a request reached through a quoted key, such as `ctx['req'].params.id`.
