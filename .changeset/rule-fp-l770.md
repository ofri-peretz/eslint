---
'eslint-plugin-reliability': patch
---

- `no-callback-in-promise` skips test files by default (`ignoreTestFiles: false` restores the old behaviour).
- `no-missing-null-checks` no longer reports the first `pop()` / `shift()` of a `split()` on a non-empty string.
