---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
---

feat(reliability): eight array, promise and operator rules from unicorn, in `recommended` as warnings. `no-accidental-bitwise-operator` (`obj & obj.prop`), `no-array-push-result` (`return list.push(x)`), `no-async-finally-callback` (`p.finally(async () => ...)`), `require-join-separator` (`list.join()`), `no-confusing-array-splice` (`arr.splice(i, 1, x)`), `no-confusing-array-with` (`arr.with(-1, x)`), `no-combinable-comparison` (`a === b || a < b`) and `require-to-fixed-digits` (`n.toFixed()`). They match unicorn/no-accidental-bitwise-operator, no-return-array-push, no-async-promise-finally, require-array-join-separator, no-confusing-array-splice, no-confusing-array-with, no-double-comparison and require-number-to-fixed-digits-argument.
