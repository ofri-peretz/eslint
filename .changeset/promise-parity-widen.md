---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
'eslint-plugin-maintainability': minor
'oxlint-plugin-maintainability': minor
---

feat: three promise rules now report what eslint-plugin-promise reports, so each may report more on upgrade (see each rule's "Behaviour" section). `no-double-promise-settle` follows every path through the executor (branches, loops, `switch`, `try`/`catch`/`finally`, nested callbacks) and passes all 31 of `no-multiple-resolved`'s cases. `no-redundant-promise-wrap` also reports `Promise.resolve`/`Promise.reject` returned from `.then(ok, err)` and `.catch` handlers: 51/51 of `no-return-wrap`. `no-unhandled-promise` treats `p["catch"](h)` as `.catch`, ignores Cypress `cy` chains and reports an empty `.then` rejection handler: 31/43 of `catch-or-return`, the rest deliberate (a two-argument `.then` counts as handled).
