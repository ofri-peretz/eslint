---
title: no-weak-secret
description: 'The rule provides LLM-optimized error messages (Compact 2-line format) with actionable security guidance:'
tags: ['security', 'jwt']
category: security
severity: critical
cwe: CWE-326
autofix: false
---

> Require strong secrets (256+ bits) for HMAC-based JWT signing

<!-- @rule-summary -->

The rule provides LLM-optimized error messages (Compact 2-line format) with actionable security guidance:
<!-- @/rule-summary -->

**Severity:** 🟠 High  
**CWE:** [CWE-326](https://cwe.mitre.org/data/definitions/326.html)

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
⚠️ CWE-326 OWASP:A04 CVSS:5.9 | Inadequate Encryption Strength detected | MEDIUM
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A04_2021/
```

### Message Components

| Component                 | Purpose                | Example                                                                                                                                                                                                                                                       |
| :------------------------ | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Risk Standards**        | Security benchmarks    | [CWE-326](https://cwe.mitre.org/data/definitions/326.html) [OWASP:A04](https://owasp.org/Top10/A04_2021-Injection/) [CVSS:5.9](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description**     | Specific vulnerability | `Inadequate Encryption Strength detected`                                                                                                                                                                                                                     |
| **Severity & Compliance** | Impact assessment      | `MEDIUM`                                                                                                                                                                                                                                                      |
| **Fix Instruction**       | Actionable remediation | `Follow the remediation steps below`                                                                                                                                                                                                                          |
| **Technical Truth**       | Official reference     | [OWASP Top 10](https://owasp.org/Top10/A04_2021-Injection/)                                                                                                                                                                                                   |

## Rule Details

This rule detects weak secrets used for HMAC-based JWT signing. Weak secrets can be brute-forced offline, allowing attackers to forge tokens.

## Examples

### ❌ Incorrect

```javascript
// Known weak patterns
jwt.sign(payload, 'secret');
jwt.sign(payload, 'password');
jwt.sign(payload, 'changeme');

// Short secrets (<32 characters)
jwt.sign(payload, 'shortkey');

// The same literals one const away, behind an env fallback, or in bytes
jwt.sign(payload, process.env.JWT_SECRET || 'secret');
await new SignJWT(claims)
  .setProtectedHeader({ alg: 'HS256' })
  .sign(new TextEncoder().encode('secret'));
expressjwt({ secret: 'shhhhhhared-secret', algorithms: ['HS256'] });
```

### ✅ Correct

```javascript
// Environment variable
jwt.sign(payload, process.env.JWT_SECRET);

// Long secret (32+ characters)
jwt.sign(payload, 'ThisIsAVeryStrongSecretThatIs32Ch+');

// Generated secret
jwt.sign(payload, crypto.randomBytes(32).toString('hex'));

// Test files are skipped; node:crypto Sign objects are not JWT signers
signer.sign(privateKey, 'base64'); // 'base64' is an encoding, not a secret
```

## Options

| Option                     | Type       | Default | Description                                                                                                     |
| -------------------------- | ---------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| `minSecretLength`          | `integer`  | `32`    | Minimum secret length in characters                                                                             |
| `trustedSanitizers`        | `string[]` | `[]`    | **No effect** — accepted so existing configs stay valid; the rule does not read it yet.                         |
| `trustedAnnotations`       | `string[]` | `[]`    | **No effect** — accepted so existing configs stay valid; the rule does not read it yet.                         |
| `strictMode`               | `boolean`  | `false` | **No effect** — accepted so existing configs stay valid; the rule does not read it yet.                         |
| `allowNestAuthShortSecret` | `boolean`  | `false` | Stop reporting `allowShortSecret: true` of `@nestjs/authentication`, for a secret other services already share. |

`@nestjs/authentication` 0.1.7 accepts an HMAC secret under the hash's size when
`allowShortSecret: true` is passed to `JwtSigner`, `JwtVerifier`,
`JwtBearerProvider` (or `super()` of a subclass) or to the `accessToken` of
`AuthenticationModule.forRoot()`. The rule reports that property, with the key's
length when the key is a literal.

```javascript
{
  "jwt/no-weak-secret": ["error", {
    "minSecretLength": 32
  }]
}
```

| Option            | Type    | Default | Description                   |
| ----------------- | ------- | ------- | ----------------------------- |
| `minSecretLength` | integer | 32      | Minimum secret length (chars) |

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Reassignable Bindings

**Why**: the secret is read through a same-file `const`, a never-reassigned `let`, an `||` / `??` fallback and a byte wrapper, but a `let` / `var` that is reassigned may hold something else when it is used.

```typescript
const weakSecret = 'abc';
jwt.sign(payload, weakSecret); // ❌ detected through the const

// ⚠️ NOT DETECTED - the let is reassigned
let secret = 'abc';
if (process.env.JWT_SECRET) secret = process.env.JWT_SECRET;
jwt.sign(payload, secret);
```

**Mitigation**: Use environment variables. Apply TypeScript branded types for validated secrets.

### Concatenated Secrets

**Why**: String operations are not evaluated statically.

```typescript
// ❌ NOT DETECTED - Concatenated weak parts
const part1 = 'short';
const part2 = 'key';
jwt.sign(payload, part1 + part2); // Still weak, but not detected
```

**Mitigation**: Use single, long secret strings. Avoid dynamic secret construction.

### Encoded Weak Secrets

**Why**: Base64/hex encoding can hide a weak underlying secret.

```typescript
// ❌ NOT DETECTED - Encoded but short underlying value
const encoded = Buffer.from('weak').toString('base64'); // 'd2Vhaw=='
jwt.sign(payload, encoded); // String is long enough but entropy is low
```

**Mitigation**: Validate secret entropy at runtime. Use cryptographically random secrets.

### Environment Variable Values

**Why**: The rule trusts environment variables but cannot verify their actual values.

```typescript
// ❌ NOT DETECTED - Weak secret in env var
// .env: JWT_SECRET=password
jwt.sign(payload, process.env.JWT_SECRET); // Trusts the env var
```

**Mitigation**: Use secret rotation policies. Validate secret strength at application startup.

### Secrets from Configuration Files

**Why**: Values loaded from config files are treated as safe.

```typescript
// ❌ NOT DETECTED - Weak secret in config
import { JWT_SECRET } from './config'; // Config contains 'weak123'
jwt.sign(payload, JWT_SECRET);
```

**Mitigation**: Apply secret validation at config load time. Use environment variables for secrets.

## Further Reading

- [RFC 8725 - JWT Best Practices](https://tools.ietf.org/html/rfc8725)
