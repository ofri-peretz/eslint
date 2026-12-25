---
'eslint-plugin-maintainability': patch
---

`nested-complexity-hotspots`: a function body now starts a new nesting context (callbacks no longer inherit the depth of the code around the call), and a `try` nested too deep is reported.
