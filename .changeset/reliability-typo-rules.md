---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
---

feat(reliability): five rules for one-character slips that still parse, all in `recommended`: `no-identical-operands` (`a.x === a.x`, `a && a`), `no-combined-case-values` (`case a, b:`), `no-transposed-assignment-operator` (`x =+ y`), `no-overwritten-increment` (`x = x++`) and `no-unthrown-error` (`new FooError()` never thrown). They match sonarjs/no-identical-expressions, comma-or-logical-or-case, non-existent-operator, no-useless-increment and no-unthrown-error, and unicorn/no-duplicate-logical-operands.
