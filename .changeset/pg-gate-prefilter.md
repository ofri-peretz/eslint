---
'eslint-plugin-postgresql-security': patch
---

The PostgreSQL gate checks a file's text before walking or parsing it, and keeps a small summary of each relatively-imported module instead of re-parsing it. Under oxlint on 3.3k files the plugin's cost drops from 12 s to 5 s; findings are unchanged.
