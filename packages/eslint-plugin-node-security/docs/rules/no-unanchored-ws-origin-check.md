---
title: no-unanchored-ws-origin-check
description: Disallow a WebSocket Origin allowlist regex without ^ and $ anchors
tags: ['security', 'websocket', 'origin', 'cswsh', 'cwe-1385', 'nodejs']
category: security
severity: high
cwe: CWE-1385
owasp: 'A01:2021'
autofix: false
---

> **Keywords:** WebSocket, ws, Origin header, cross-site WebSocket hijacking, CSWSH, regex anchor, CWE-1385, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-1385](https://cwe.mitre.org/data/definitions/1385.html)  
> **OWASP:** [A01:2021-Broken Access Control](https://owasp.org/Top10/A01_2021-Broken_Access_Control/)

<!-- @rule-summary -->

Disallow a WebSocket Origin allowlist regex without ^ and $ anchors
<!-- @/rule-summary -->

Detects a WebSocket handshake that admits an Origin through a regex missing its `^` or `$` anchor. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages with fix suggestions.

**🚨 Security rule** | **Not in `recommended`; on in `strict`**

## Quick Summary

| Aspect            | Details                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-1385](https://cwe.mitre.org/data/definitions/1385.html) (Missing Origin Validation in WebSockets) |
| **Severity**      | High (cross-site WebSocket hijacking of a logged-in user)                                              |
| **Auto-Fix**      | None                                                                                                   |
| **Category**      | Security                                                                                               |
| **Best For**      | `ws` servers that rely on the Origin header to keep other sites out                                    |

## Vulnerability and Risk

**Vulnerability:** Browsers attach cookies to a cross-site WebSocket handshake, and the Same-Origin Policy does not apply to WebSockets. The Origin header is the only thing that tells the application's own page apart from an attacker's page riding the user's session.

**Risk:** An allowlist written as `/^https:\/\/console\.corp\.local/` admits `https://console.corp.local.attacker.example`, a host the attacker owns. A regex without `^` admits `https://evilconsole.corp.local`. Either way the attacker's page opens the socket with the victim's cookies and reads or drives the session. The protocol-ctf ws-2 lab is this shape.

## Rule Details

The rule reports `R.test(origin)`, `R.exec(origin)` or `origin.match(R)` where `R` is a regex literal (inline or through a `const`) with a top-level alternative that does not start with `^` or does not end with an unescaped `$`, and `origin` is the handshake's Origin header (inline or through a `const`; `?? ''` and `?.` are followed), read from:

- `req.headers.origin` of an `.on('upgrade', (req) => ...)` listener;
- `req.headers.origin` of a `ws` server's `.on('connection', (ws, req) => ...)`;
- `info.origin` or `info.req.headers.origin` of a `verifyClient` callback in `new WebSocketServer({...})` options.

A `ws` server is proven by import provenance, never by spelling.

## Examples

### ❌ Incorrect

```typescript
import { WebSocketServer } from 'ws';

const TRUSTED_ORIGIN = /^https:\/\/console\.corp\.local/; // no $
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  if (!TRUSTED_ORIGIN.test(req.headers.origin ?? '')) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});
```

### ✅ Correct

```typescript
import { WebSocketServer } from 'ws';

const ALLOWED_ORIGINS = new Set(['https://console.corp.local']);
const wss = new WebSocketServer({
  port: 8080,
  verifyClient: (info) => ALLOWED_ORIGINS.has(info.origin),
});

// or, when a regex is needed, anchor every alternative at both ends
const TRUSTED_ORIGIN = /^https:\/\/(?:console|admin)\.corp\.local$/;
```

## Not a finding

- **Exact comparisons**: `origin === 'https://console.example'`, `ALLOWED.has(origin)`.
- **Every alternative anchored**: `/^https:\/\/a\.example$|^https:\/\/b\.example$/`.
- **Regexes on other headers or on `req.url`**.
- **Origin checks in plain HTTP handlers** (CORS) are out of scope here.

## Related Rules

- [`require-ws-message-authorization`](./require-ws-message-authorization.md) — The message side of the same server: a handler that serves a record chosen by the message without checking it against the user

## Known False Negatives

### Regexes the rule does not evaluate

```typescript
// NOT DETECTED: the pattern is built at runtime
new RegExp(`^https://${host}`).test(req.headers.origin);
```

`new RegExp(string)` is not evaluated. An alternative wrapped in its own group, `(^a$)|(^b$)`, is read as unanchored (a false positive): write `^(?:a|b)$`.

**Mitigation:** Compare against a `Set` of exact origins instead of a regex.

## Further Reading

- **[OWASP WebSocket Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)** — Origin validation
- **[CWE-1385: Missing Origin Validation in WebSockets](https://cwe.mitre.org/data/definitions/1385.html)** — Official CWE entry
