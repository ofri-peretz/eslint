---
'eslint-plugin-reliability': patch
'oxlint-plugin-reliability': patch
---

fix(reliability): two false positives from an outside-repo scan. `no-identical-operands` no longer reports `x === x` / `x == x` on a plain identifier (the NaN idiom, like `x !== x` already). `no-negated-equality-operand` no longer reports `!a === !b` / `!a !== !b`, the boolean XOR idiom.
