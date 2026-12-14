---
'eslint-plugin-maintainability': patch
---

Cut false positives found by the pinned-corpus scan. `no-same-value-returns` no longer flags a parameter returned by an anonymous pipeline step or hook, or a variable rewritten inside a loop. `no-same-line-if` no longer flags `} if` after an `if` that always returns, throws, breaks or continues.
