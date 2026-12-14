---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
---

feat(reliability): five loop and collection rules from unicorn and sonarjs, in `recommended` as warnings. `no-loop-counter-reassignment` (`i = 0` inside the loop that steps `i`), `no-equality-loop-exit` (`for (…; i != n; i += 2)`), `no-boolean-sort-comparator` (`items.sort((a, b) => a > b)`), `no-shared-fill-reference` (`Array(3).fill({})`) and `no-duplicate-set-entry` (`new Set([1, 1])`). They match sonarjs/updated-loop-counter and no-equals-in-for-termination, and unicorn/no-boolean-sort-comparator, no-array-fill-with-reference-type and no-duplicate-set-values.

Graded on the incumbents' own tests: 41/41, no upstream tests, 164/183, 106/126, 40/40. The sort and fill misses need type flow we do not do (JSDoc types, imported and generic types, `interface extends Array`, `array[method]`). `no-always-zero-arithmetic` now says the result can also be -0 or NaN.
