---
'eslint-plugin-mcp-sdk-security': minor
---

Add `no-unchecked-authorization-url` (CWE-78, CVE-2025-6514): reports an OAuth client provider's `redirectToAuthorization` opening the server-supplied URL through `open()`, `child_process` or `shell.openExternal` with no scheme allowlist. On in `recommended` and `strict`.
