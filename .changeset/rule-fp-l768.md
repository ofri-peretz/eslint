---
'eslint-plugin-conventions': patch
'eslint-plugin-reliability': patch
'eslint-plugin-maintainability': patch
---

Fewer false positives found on 15 real repos: no-commented-code skips prose that opens with if/return/a call, no-nested-then sees later chain links and intermediate-function locals, identical-functions skips subclass constructors, no-misleading-unbraced-body skips minified code.
