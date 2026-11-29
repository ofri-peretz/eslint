---
'eslint-plugin-postgresql-security': patch
---

fix: `no-unsafe-query` no longer reports `${q.where}` / `${q.suffix}` when `q` is the result of a same-file helper that builds those properties only from constant SQL fragments and numeric `$N` placeholders. Exported or async helpers, returns that are not object literals, spreads, properties built from parameters or request data, and callers that overwrite or pass on the object still report.
