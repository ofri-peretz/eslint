---
'eslint-plugin-reliability': patch
---

Fewer false positives from outside-repo scans. `no-overwritten-element` skips a reset to an empty value that is refilled next (`scope.items = []; scope.items = load()`). `no-loop-counter-reassignment` allows a skip-ahead to a scan result the loop body declared (`const end = scan(s, i); i = end`). `valid-promise-method-args` allows the trailing string label RSVP-style `.then`, `.catch` and `.finally` accept. `no-all-identical-branches` skips a conditional whose branches carry a comment explaining why they match.
