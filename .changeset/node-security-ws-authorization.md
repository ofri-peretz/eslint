---
'eslint-plugin-node-security': minor
'oxlint-plugin-node-security': minor
---

Add `require-ws-message-authorization` (CWE-639) and `no-unanchored-ws-origin-check` (CWE-1385), both in `strict`. The first reports a `ws` message handler that serves a record chosen by the message without checking it against the connection's user. The second reports a WebSocket Origin allowlist regex missing its `^` or `$` anchor.
