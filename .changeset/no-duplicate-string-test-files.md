---
'eslint-plugin-maintainability': patch
---

`no-duplicate-string` no longer reports in test and example files, where repeated titles, fixtures and assertion messages are intended. Set `ignoreTestFiles: false` to report there too.
