---
'eslint-plugin-postgresql-security': patch
---

`no-unsafe-query` no longer reports SQL fragments built from literals and bound placeholders behind a conditional, `ORDER BY` values guarded by an in-function allowlist check, or module-level and const-table constant fragments. Look-alike unsafe shapes still report.
