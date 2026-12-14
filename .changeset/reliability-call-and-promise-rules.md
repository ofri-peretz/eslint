---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
---

feat(reliability): five call and promise rules from sonarjs and unicorn, in `recommended` as warnings. `no-literal-call` (`5()`), `no-void-result-use` (`const x = save()` where `save` never returns), `no-extra-arguments` (`add(1, 2, 3)` against `add(a, b)`), `no-impossible-char-comparison` (`s[0] === 'ab'`) and `no-double-promise-settle` (`resolve()` after `reject()` on a fall-through path). They match sonarjs/no-literal-call, no-use-of-empty-return-value and no-extra-arguments, and unicorn/no-invalid-character-comparison and no-multiple-promise-resolver-calls.
