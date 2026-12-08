---
'eslint-plugin-secure-coding': patch
---

fix: no-xpath-injection no longer crashes on template nodes without `quasis` (for example nodes from `@angular-eslint/template-parser`). Such a node is treated as having no literal text instead of throwing.
