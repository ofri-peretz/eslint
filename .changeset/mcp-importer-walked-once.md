---
'eslint-plugin-mcp-sdk-security': patch
---

perf: look up handlers registered in another file faster. A file that exports no function no longer makes the rules read its neighbours, and a server file is walked once instead of once per file beside it. Findings do not change.
