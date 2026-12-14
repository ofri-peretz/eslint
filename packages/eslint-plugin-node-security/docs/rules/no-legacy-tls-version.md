---
title: no-legacy-tls-version
description: Disallow TLS 1.0, TLS 1.1 and SSLv3 in tls, https and http2 options
tags: ['security', 'tls', 'cryptography', 'cwe-327', 'nodejs']
category: security
severity: high
cwe: CWE-327
owasp: 'A02:2021'
autofix: false
---

> **Keywords:** tls, https, http2, minVersion, maxVersion, secureProtocol, TLSv1, SSLv3, CWE-327, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-327](https://cwe.mitre.org/data/definitions/327.html)  
> **OWASP:** [A02:2021-Cryptographic Failures](https://owasp.org/Top10/A02_2021-Cryptographic_Failures/)

<!-- @rule-summary -->

Disallow TLS 1.0, TLS 1.1 and SSLv3 in tls, https and http2 options
<!-- @/rule-summary -->

Detects a `minVersion`, `maxVersion` or `secureProtocol` option that selects SSLv3, TLS 1.0 or TLS 1.1. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Not in `recommended`; on in `strict`**

## Quick Summary

| Aspect            | Details                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-327](https://cwe.mitre.org/data/definitions/327.html) (Use of a Broken or Risky Cryptographic Algorithm) |
| **CVSS**          | 7.5 High                                                                                                      |
| **Severity**      | High (downgrade to protocols with known attacks)                                                              |
| **Auto-Fix**      | None                                                                                                          |
| **Category**      | Security                                                                                                      |
| **Best For**      | Node.js code that uses the core APIs described below                                                          |

## Vulnerability and Risk

**Vulnerability:** SSLv3, TLS 1.0 and TLS 1.1 have known attacks (POODLE, BEAST) and are deprecated by RFC 8996.

**Risk:** A connection that allows them can be downgraded by an active attacker and then decrypted.

## Rule Details

The rule reads the options object of a `tls`, `https` or `http2` call (`connect`, `createServer`, `createSecureContext`, `request`, `get`, `new Agent`, and the rest of those modules; the object may be inline or a single-assignment `const`) and reports:

- `minVersion` or `maxVersion` equal to `'SSLv3'`, `'TLSv1'` or `'TLSv1.1'`;
- `secureProtocol` equal to a `SSLv2`, `SSLv3`, `TLSv1` or `TLSv1_1` method name (`TLSv1_method`, `TLSv1_1_client_method`, and so on).

These are the identifiers Node defines for the options; no other string is judged. A missing option is not a finding. An options object with a spread is not evaluated. The binding is proven from the module (named, renamed, namespace, `require`, `node:` specifier, bracket access).

## Examples

### ❌ Incorrect

```typescript
import tls from 'node:tls';

tls.connect({ host, port, minVersion: 'TLSv1' });
tls.createSecureContext({ secureProtocol: 'TLSv1_method' });
```

### ✅ Correct

```typescript
import tls from 'node:tls';

tls.connect({ host, port, minVersion: 'TLSv1.2' });
tls.createSecureContext({ minVersion: 'TLSv1.3' });
```

## Options

This rule has no options.

## When Not To Use It

- A test that exercises a legacy server on purpose.
- A private network where a legacy device cannot be upgraded; compensate with network isolation.

## Related Rules

- [`no-disabled-certificate-validation`](https://www.npmjs.com/package/eslint-plugin-browser-security): Certificate validation switched off
- [`no-weak-hash-algorithm`](./no-weak-hash-algorithm.md): Weak hashes

## Known False Negatives

### Versions set elsewhere

```typescript
// NOT DETECTED: assignment to the global default
tls.DEFAULT_MIN_VERSION = 'TLSv1';
```

**Mitigation:** Set `--tls-min-v1.2` for the process and review `tls.DEFAULT_MIN_VERSION` assignments.

## Further Reading

- **[RFC 8996](https://www.rfc-editor.org/rfc/rfc8996)**: Deprecating TLS 1.0 and 1.1
- **[Node.js TLS](https://nodejs.org/api/tls.html#tlscreatesecurecontextoptions)**: Option reference
