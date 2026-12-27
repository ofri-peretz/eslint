---
'eslint-plugin-mcp-sdk-security': patch
---

fix: do not run out of memory next to a large bundle. The rules read the server files beside the one they lint, and parsing a 17 MB bundle took over 1 GB. Files over 1 MB beside a linted file are no longer read, so a handler registered only in such a file is not found.
