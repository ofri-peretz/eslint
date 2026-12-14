---
'eslint-plugin-reliability': patch
'oxlint-plugin-reliability': patch
---

fix(reliability): `no-duplicate-branch-body` no longer reports an `else if` whose body matches a branch that is not directly above it. The conditions in between can guard it (`else if (!d)` before `else if (s.key > d.key)`), so merging them reorders the checks.
