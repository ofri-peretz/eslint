---
'eslint-plugin-secure-coding': patch
---

`no-redos-vulnerable-regex`: stop reporting a cross-quantifier trade when the second quantifier is a greedy run to the line end that only `$` follows (`/^#[ \t]+(.+)$/m`). The check is structural: the run's complement must be a subset of what `$` accepts.
