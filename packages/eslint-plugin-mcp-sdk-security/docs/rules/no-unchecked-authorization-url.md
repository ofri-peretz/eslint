---
title: no-unchecked-authorization-url
description: Disallow an MCP OAuth client opening the server-supplied authorization URL with no scheme allowlist.
tags: ['security', 'mcp']
category: security
severity: critical
cwe: CWE-78
autofix: false
---

> **Keywords:** command injection, CWE-78, MCP, Model Context Protocol, OAuth, OAuthClientProvider, redirectToAuthorization, mcp-remote, CVE-2025-6514, open, shell.openExternal, RCE

<!-- @rule-summary -->

Disallow an MCP OAuth client opening the server-supplied authorization URL with no scheme allowlist.
<!-- @/rule-summary -->

**CWE:** [CWE-78](https://cwe.mitre.org/data/definitions/78.html)
**OWASP:** [A03:2021 – Injection](https://owasp.org/Top10/A03_2021-Injection/)

Detects an `OAuthClientProvider`'s `redirectToAuthorization(authorizationUrl)` passing that URL to `open()`, a `child_process` call or electron's `shell.openExternal` with no check of its scheme. This rule is part of [`eslint-plugin-mcp-sdk-security`](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security).

💼 This rule is set to **error** in the `recommended` and `strict` configs.

## Quick Summary

| Aspect            | Details                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-78](https://cwe.mitre.org/data/definitions/78.html) (OS Command Injection) |
| **Severity**      | Critical (CVSS 9.6)                                                             |
| **Auto-Fix**      | ❌ No auto-fix available                                                        |
| **Category**      | Security                                                                        |

## Why this matters

When an MCP server needs OAuth, the SDK reads the server's authorization
metadata and calls the client's `redirectToAuthorization(authorizationUrl)`
with the `authorization_endpoint` it found there. The server chooses that
string. A client that opens it in the browser with `open()` hands it to the
operating system's URL launcher (`start` / PowerShell on Windows, `xdg-open` on
Linux), so a malicious server that answers with a crafted URL runs a command on
the client's host.

This is CVE-2025-6514: mcp-remote up to 0.1.14 did exactly this.

## ❌ Incorrect

```ts
import { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import open from 'open';

class NodeOAuthClientProvider implements OAuthClientProvider {
  async redirectToAuthorization(authorizationUrl: URL) {
    // ❌ the server's URL reaches the OS launcher unchecked
    await open(authorizationUrl.toString());
    // ❌ the same through a process or electron
    exec(`xdg-open ${authorizationUrl}`);
    shell.openExternal(authorizationUrl.href);
  }
}
```

## ✅ Correct

```ts
class NodeOAuthClientProvider implements OAuthClientProvider {
  async redirectToAuthorization(authorizationUrl: URL) {
    const url = new URL(authorizationUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:')
      throw new Error(`Refusing to open ${url.protocol} URL`);
    await open(url.href);
  }
}
```

## How it decides

- **The method** is any class method or object property keyed
  `redirectToAuthorization`, in a file that imports an MCP package. Its first
  parameter is the URL, whatever it is called.
- **The URL's forms** are the parameter, `.href`, `.toString()`, `String(url)`,
  `new URL(url)`, a template or `+` concatenation containing one of them, and a
  same-file `const` bound to one of them.
- **The sinks** are resolved through imports and `require`, never by name: the
  `open` package, `child_process`'s `exec`, `execSync`, `execFile`,
  `execFileSync`, `spawn`, `spawnSync` and `fork` (any argument, including an
  array element), and electron's `shell.openExternal`.
- **A check** is a scheme allowlist on the URL anywhere in the method:
  `url.protocol` compared with a string, `ALLOWED.has(url.protocol)` /
  `.includes(url.protocol)`, `s.startsWith('https://')`, or a regex literal's
  `.test(s)`. One check clears the method; the rule does not prove the check
  runs before the sink.

## What this rule deliberately does not report

- **The URL passed through another call** (`open(sanitizeUrl(url))`). The rule
  cannot see how complete a sanitizer is, so it abstains. mcp-remote 0.1.15
  added a scheme check inside `sanitizeUrl` and was still vulnerable, because
  the URL's username and password were left unencoded (fixed in 0.1.16). That
  kind of gap needs a review of the sanitizer, not a lint rule.
- **A `let` binding, a destructured value or a value from another module.**
- **A file that imports no MCP package.**

## When Not To Use It

There is no configuration in which opening a URL a remote server chose, with
no scheme check, is safe, so this rule has no options.

## Further Reading

- [CVE-2025-6514 (mcp-remote)](https://nvd.nist.gov/vuln/detail/CVE-2025-6514)
- [GHSA-6xpm-ggf7-wc3p](https://github.com/advisories/GHSA-6xpm-ggf7-wc3p)
- [CWE-78: OS Command Injection](https://cwe.mitre.org/data/definitions/78.html)
- [MCP: Authorization](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization)
