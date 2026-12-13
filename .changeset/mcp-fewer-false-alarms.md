---
'eslint-plugin-mcp-sdk-security': minor
---

Fewer false alarms in the MCP security rules, measured on 200 published MCP servers:

- `no-ssrf-in-tool` no longer reports a request whose host is fixed (a constant, an env base, or a ternary of two fixed hosts) and a tool argument fills only the path or query.
- `no-path-traversal-in-tool` treats a server that wraps every `registerTool` handler in one guard as checked, when that guard runs before the handler, makes a `path.relative` containment check and throws on escape. The wrap may sit in a setup function that takes the server, and the guard may run in a `try` whose `catch` returns an error.
- `require-http-transport-hardening` counts a header-checking `app.use(path, middleware)` (a bearer token or API key check) as authentication for routes under that path.
