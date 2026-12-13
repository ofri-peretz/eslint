---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
---

feat(reliability): three rules from sonarjs, in `recommended` as warnings. `no-write-only-collection` (a local array, Map or Set that is only filled), `no-empty-collection-read` (a read of a collection that is never filled) and `no-mismatched-loop-counter` (a `for` test and update that share no variable). They match sonarjs/no-unused-collection, no-empty-collection and misplaced-loop-counter, and pass all 17, 33 and 3 of those rules' own valid and invalid cases.
