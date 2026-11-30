---
title: require-ws-message-authorization
description: Require a ws message handler to check a message-chosen record against the connection user
tags: ['security', 'websocket', 'authorization', 'cwe-639', 'nodejs', 'idor']
category: security
severity: high
cwe: CWE-639
owasp: 'A01:2021'
autofix: false
---

> **Keywords:** WebSocket, ws, message handler, authorization, IDOR, user-controlled key, CWE-639, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-639](https://cwe.mitre.org/data/definitions/639.html)  
> **OWASP:** [A01:2021-Broken Access Control](https://owasp.org/Top10/A01_2021-Broken_Access_Control/)

<!-- @rule-summary -->

Require a ws message handler to check a message-chosen record against the connection user
<!-- @/rule-summary -->

Detects a `ws` message handler that reads or writes a record chosen by the message without checking that record against the connection's user. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages with fix suggestions.

**🚨 Security rule** | **Not in `recommended`; on in `strict`**

## Quick Summary

| Aspect            | Details                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-639](https://cwe.mitre.org/data/definitions/639.html) (Authorization Bypass Through User-Controlled Key) |
| **Severity**      | High (any logged-in user reads or writes any record)                                                          |
| **Auto-Fix**      | None                                                                                                          |
| **Category**      | Security                                                                                                      |
| **Best For**      | Chat, collaboration and dashboard servers built on `ws`                                                       |

## Vulnerability and Risk

**Vulnerability:** A WebSocket authenticates once, at login or at the upgrade. Every message after that names its own target: `{ type: 'join', room: 'staff' }`. A handler that indexes server state with that target and sends the result back trusts the client to ask only for what it may see.

**Risk:** Any authenticated client names another user's room, document or account and gets it. The protocol-ctf ws-1 lab is this shape: its `say` handler checks `USERS[ws.user].rooms.includes(msg.room)`, its `join` handler checks only that the room exists, so a guest who sends `join staff` receives the staff history.

## Rule Details

The rule reads an inline `ws.on('message', fn)` registered inside an inline `wss.on('connection', (ws) => ...)` listener, where `wss` is proven by import provenance to be a `ws` server (`WebSocketServer`, `Server`, `WebSocket.Server`; default, namespace, named and `require` forms). Inside the handler it reports a computed access `STORE[key]` when:

- `key` is derived from the handler's parameters (the raw frame, through `JSON.parse`, destructuring and assignment);
- `STORE` is neither the connection (`ws.drafts[...]` is the client's own state) nor derived from the message;
- the access is used: it reaches a call argument (sent, stringified, broadcast) or a method is called on it (`ROOMS[key].push(...)`);
- no guard covers it. A guard is an `if`, ternary or `&&` around the access, or an earlier `if` in an enclosing block whose consequent returns or throws, whose test names both the connection's identity (a `ws.<prop>` read, or a variable derived from one) and the same key.

## Examples

### ❌ Incorrect

```typescript
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ port: 8080 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (!ws.user) return; // logged in, but not authorized for this room
    if (!HISTORY[msg.room]) return; // the room exists, nothing more
    ws.send(JSON.stringify({ history: HISTORY[msg.room] }));
  });
});
```

### ✅ Correct

```typescript
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ port: 8080 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (!ws.user) return;
    if (!USERS[ws.user].rooms.includes(msg.room)) return; // per-message check
    ws.send(JSON.stringify({ history: HISTORY[msg.room] }));
  });
});
```

## Not a finding

- **A lookup bound to a variable** (`const u = USERS[msg.user]`) or only tested (`if (!HISTORY[msg.room])`). The login credential check has exactly that shape, and the value never leaves the server as written.
- **State on the connection itself** (`ws.drafts[msg.slot]`): it is the client's own.
- **A key not derived from the message** (`HISTORY[DEFAULT_ROOM]`).
- **Other emitters**: a `connection` listener on socket.io or `net` is not a `ws` server.

## Related Rules

- [`no-unanchored-ws-origin-check`](./no-unanchored-ws-origin-check.md) — The handshake side of the same server: an Origin allowlist regex without `^` and `$`

## Known False Negatives

### Handlers the rule does not follow

```typescript
// NOT DETECTED: the handler is passed by reference
wss.on('connection', (ws) => ws.on('message', onMessage));
```

Handlers passed by reference, servers built in another file and the `handleUpgrade` callback form are not followed. The guard's polarity is not checked either: `if (isMember(ws.user, k)) return;` counts as a guard, because it proves the author compared the two, not that the comparison is right.

**Mitigation:** Register the message handler inline, or put the membership check in a helper the handler calls with both `ws.user` and the key.

## Further Reading

- **[OWASP WebSocket Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)** — per-message authorization
- **[CWE-639: Authorization Bypass Through User-Controlled Key](https://cwe.mitre.org/data/definitions/639.html)** — Official CWE entry
