---
title: no-short-key-size
description: Disallow generating an RSA or DSA key pair with a modulus under 2048 bits
tags: ['security', 'cryptography', 'key-size', 'cwe-326', 'nodejs']
category: security
severity: medium
cwe: CWE-326
owasp: 'A02:2021'
autofix: false
---

> **Keywords:** generateKeyPair, generateKeyPairSync, modulusLength, RSA, DSA, key size, CWE-326, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-326](https://cwe.mitre.org/data/definitions/326.html)  
> **OWASP:** [A02:2021-Cryptographic Failures](https://owasp.org/Top10/A02_2021-Cryptographic_Failures/)

<!-- @rule-summary -->

Disallow generating an RSA or DSA key pair with a modulus under 2048 bits
<!-- @/rule-summary -->

Detects `crypto.generateKeyPair` or `generateKeyPairSync` for `rsa`, `rsa-pss` or `dsa` with a literal `modulusLength` below 2048. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Not in `recommended`; on in `strict`**

## Quick Summary

| Aspect            | Details                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-326](https://cwe.mitre.org/data/definitions/326.html) (Inadequate Encryption Strength) |
| **CVSS**          | 5.9 Medium                                                                                  |
| **Severity**      | Medium (key recoverable with dedicated effort)                                              |
| **Auto-Fix**      | None                                                                                        |
| **Category**      | Security                                                                                    |
| **Best For**      | Node.js code that uses the core APIs described below                                        |

## Vulnerability and Risk

**Vulnerability:** An RSA or DSA modulus shorter than 2048 bits is within reach of factoring at a cost that falls every year; NIST SP 800-131A disallows it for signing and key transport.

**Risk:** A key factored offline lets an attacker forge signatures or decrypt traffic that was protected with it, and the key usually outlives the code that generated it.

## Rule Details

The rule reports the `modulusLength` value when the key type (first argument, a literal or single-assignment `const`) is `'rsa'`, `'rsa-pss'` or `'dsa'` and the length is a number below 2048. The options object may be inline or a single-assignment `const`; an options object with a spread is not evaluated. Other key types (`ec`, `ed25519`, `x25519`) have no `modulusLength` and are not reported. The binding is proven from `crypto` or `node:crypto`, never from the spelling.

Elliptic-curve strength is not judged here: there is no structural test for a weak `namedCurve` that does not rely on a list of names. This rule is distinct from [`no-insecure-key-derivation`](./no-insecure-key-derivation.md) (PBKDF2 cost) and [`no-weak-dh-parameters`](./no-weak-dh-parameters.md) (Diffie-Hellman primes).

## Examples

### ❌ Incorrect

```typescript
import { generateKeyPairSync } from 'node:crypto';

generateKeyPairSync('rsa', { modulusLength: 1024 });
```

### ✅ Correct

```typescript
import { generateKeyPairSync } from 'node:crypto';

generateKeyPairSync('rsa', { modulusLength: 3072 });
generateKeyPairSync('ed25519');
```

## Options

This rule has no options.

## When Not To Use It

- Test fixtures that need a cheap key and never leave the test run.
- Interop with a legacy peer that cannot accept more: document and scope the rule off.

## Related Rules

- [`no-weak-dh-parameters`](./no-weak-dh-parameters.md): Weak Diffie-Hellman groups
- [`no-insecure-key-derivation`](./no-insecure-key-derivation.md): Low PBKDF2 cost

## Known False Negatives

### Lengths the rule cannot read

```typescript
// NOT DETECTED: the length comes from configuration
generateKeyPairSync('rsa', { modulusLength: config.bits });
```

**Mitigation:** Validate the configured size against a floor where it is read.

## Further Reading

- **[CWE-326: Inadequate Encryption Strength](https://cwe.mitre.org/data/definitions/326.html)**: Official CWE entry
- **[NIST SP 800-131A](https://csrc.nist.gov/pubs/sp/800/131/a/r2/final)**: Transitions for cryptographic algorithms
