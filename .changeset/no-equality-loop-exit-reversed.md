---
'eslint-plugin-reliability': patch
'oxlint-plugin-reliability': patch
---

`no-equality-loop-exit` now reports a loop whose counter sits on the right of the exit test, as in `for (let i = 0; n !== i; i += 3)`.
