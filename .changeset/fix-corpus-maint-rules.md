---
'eslint-plugin-maintainability': patch
---

fix: stop corpus false positives in no-same-value-returns and no-same-line-if

`no-same-value-returns` no longer flags a parameter returned by an anonymous pipeline step or hook, or a variable rewritten inside a loop. `no-same-line-if` no longer flags `} if` after an `if` that always returns, throws, breaks or continues.
