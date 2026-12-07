---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
'eslint-plugin-maintainability': minor
'oxlint-plugin-maintainability': minor
---

feat(reliability, maintainability): five rules for promise combinators, listener removal and nesting. In reliability's `recommended` as errors: `no-await-in-promise-combinator` (`Promise.all([await a, b])` runs the awaited one first, not in parallel), `no-single-promise-combinator` (`Promise.all([p])` wraps one promise for nothing) and `no-inline-listener-removal` (`removeEventListener('x', () => …)` removes nothing). In maintainability's `recommended` as warnings: `no-redundant-promise-wrap` (`return Promise.resolve(x)` inside an async function) and `prefer-merged-if` (an `if` whose only statement is another `if`). They match unicorn/no-await-in-promise-methods, no-single-promise-in-promise-methods, no-invalid-remove-event-listener and no-useless-promise-resolve-reject, and sonarjs/no-collapsible-if.

no-then-property also reports `export * as then from '...'`, a namespace re-export that makes the module thenable.
