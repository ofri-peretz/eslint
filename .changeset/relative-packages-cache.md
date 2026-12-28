---
'eslint-plugin-import-next': patch
---

`no-relative-packages` runs faster on large repositories: it looks for each `package.json` once instead of once per directory below it. Its findings are unchanged.
