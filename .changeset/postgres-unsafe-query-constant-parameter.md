---
'eslint-plugin-postgresql-security': patch
---

`no-unsafe-query` no longer reports an interpolated parameter that only constants can reach. A function-local `sort` parameter, called in the same file only with string literals (`rank('ASC', …)`, `rank('DESC', …)`), is as constant as the literals. Exported functions, functions used as values, uncalled functions, spreads and reassigned or defaulted parameters still report.
