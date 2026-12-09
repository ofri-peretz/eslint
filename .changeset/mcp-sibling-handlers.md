---
'eslint-plugin-mcp-sdk-security': minor
---

feat: the `*-in-tool` rules follow tool arguments into handlers that a sibling module registers

A handler exported from one file and passed to `server.registerTool` in another is now
checked as a tool handler. It also works in plain-JS projects (espree), and if `eslint` itself
cannot be resolved the plugin skips the cross-module lookup instead of crashing.
