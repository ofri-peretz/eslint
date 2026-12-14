---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
---

feat(reliability): five operator rules from unicorn, in `recommended` as warnings. `no-xor-as-power` (`2 ^ 8` meant as `2 ** 8`), `no-negated-equality-operand` (`!a === b`), `no-repeated-compound-target` (`a += a + b`), `no-always-zero-arithmetic` (`x * 0`, `x & 0`, `0 / x`) and `no-impossible-length-comparison` (`items.length < 0`). They match unicorn/no-xor-as-exponentiation, no-negation-in-equality-check, no-misrefactored-assignment, no-constant-zero-expression and no-impossible-length-comparison.

Graded on unicorn's own tests: 34/34, 32/34, 79/79, 52/52, 76/77. The two `no-negated-equality-operand` misses are `(!x) === y`, left unreported on purpose (the parentheses mean a boolean compare). The `no-impossible-length-comparison` one is `array["length"] < 0`, which unicorn skips and we report: it is the same impossible compare.
