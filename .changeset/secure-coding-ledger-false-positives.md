---
'eslint-plugin-secure-coding': patch
'oxlint-plugin-secure-coding': patch
---

Stop four false positives reported from real repositories: `no-xpath-injection` on jsonata expressions, `no-hardcoded-credentials` on Supabase anon keys and documented `example` values, and `no-redos-vulnerable-regex` on patterns wrapped in `new RE2(...)`.
