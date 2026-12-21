---
title: no-hardcoded-session-tokens
description: This rule detects hardcoded JWT tokens (starting with eyJ), Bearer tokens, and session identifiers
tags: ['security', 'core']
category: security
severity: critical
cwe: CWE-798
autofix: false
---

> Detects hardcoded session/JWT tokens in code


<!-- @rule-summary -->
This rule detects hardcoded JWT tokens (starting with eyJ), Bearer tokens, and session identifiers
<!-- @/rule-summary -->

**Severity:** 🔴 CRITICAL  
**CWE:** [CWE-798: Use of Hard-coded Credentials](https://cwe.mitre.org/data/definitions/798.html)  
**OWASP Mobile:** [M1: Improper Credential Usage](https://owasp.org/www-project-mobile-top-10/)

## Rule Details

This rule detects hardcoded JWT tokens (starting with `eyJ`), Bearer tokens, and session identifiers. Hardcoded tokens in source code are exposed in version control, decompiled apps, and client-side code, leading to unauthorized access.

### Why This Matters

Hardcoded session tokens create critical vulnerabilities:

- **Source control exposure**: Tokens committed to Git are permanently in history
- **Client-side exposure**: Tokens in JavaScript bundles are visible to all users
- **Decompilation**: Mobile apps can be reverse-engineered to extract tokens
- **No rotation**: Hardcoded tokens can't be rotated without code changes

## ❌ Incorrect

```typescript
// Hardcoded JWT token
const authToken =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'; // ❌ CRITICAL

// Hardcoded Bearer token
fetch('https://api.example.com/data', {
  headers: {
    Authorization: 'Bearer sk_live_51H8qL2eZvKYlo2C9S...', // ❌ API key exposed
  },
});

// Hardcoded session ID
const sessionId = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6'; // ❌ Static session
localStorage.setItem('session', sessionId);
```

## ✅ Correct

```typescript
// Token from environment variable
const authToken = process.env.AUTH_TOKEN; // ✅ From environment

// Token from secure server endpoint
const response = await fetch('/api/auth/token');
const { token } = await response.json(); // ✅ Server-generated

// Session from authentication flow
async function login(username: string, password: string) {
  const response = await fetch('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  const { sessionToken } = await response.json();
  return sessionToken; // ✅ Dynamic, server-issued
}

// OAuth token exchange
const tokenResponse = await oauth2Client.getToken(authCode);
const accessToken = tokenResponse.tokens.access_token; // ✅ OAuth flow
```

## Options

| Option | Type | Default | What it does |
| ------ | ---- | ------- | ------------ |
| `sessionWords` | `string[]` | `["session","token"]` | Variable-name substrings that mark a literal as a session credential. Replaces the default list, so include the defaults you still want. |

If your code names these values differently, add your word:

```js
'secure-coding/no-hardcoded-session-tokens': ['error', { sessionWords: ['session', 'token', 'sesion'] }],
```

## Known False Negatives

### Tokens from Configuration Files

**Why**: We only detect tokens in source code literals. Tokens in JSON/YAML config files are not analyzed.

```typescript
// ❌ NOT DETECTED - Token in imported config
import config from './config.json'; // { "token": "eyJ..." }
const token = config.token;
```

**Mitigation**: Never commit config files with tokens. Use `.gitignore` and environment variables.

### Tokens in Template Strings

**Why**: Template literals with complex expressions are not fully analyzed.

```typescript
// ❌ NOT DETECTED - Template literal
const token = `Bearer ${staticToken}`; // If staticToken is hardcoded elsewhere
```

**Mitigation**: Use linters for template literals. Review all token assignments.

### Base64-Encoded Tokens

**Why**: We detect JWT format (`eyJ...`) but not all Base64-encoded tokens.

```typescript
// ❌ NOT DETECTED - Generic Base64
const encoded = 'c2VjcmV0LXRva2VuLWhlcmU='; // Base64 but not JWT format
const token = atob(encoded);
```

**Mitigation**: Never store tokens in any encoded form in source code.

## When Not To Use It

- **Test files with fake tokens.** Tests often use a made-up JWT or session id to check parsing or middleware. Turn the rule off for the test folder only.
- **Documentation and example code.** A sample that shows a sample token on purpose is not leaking one. Disable the rule on that line.
- **A token that is public by design.** For example, a fixed token that identifies your app to a public analytics endpoint. Disable the rule on that line and say why.

Prefer a single-line disable with a reason over turning the rule off everywhere:

```js
// eslint-disable-next-line secure-coding/no-hardcoded-session-tokens -- fake token for the parser test
const sessionToken = 'a1b2c3d4e5f6g7h8i9j0';
```

If the token grants access to anything real, do not disable the rule. Load it from the environment or get it from the server at run time, and revoke the one that was committed.

## 🔗 Related Rules

- [`no-hardcoded-credentials`](./no-hardcoded-credentials.md) - Detect hardcoded passwords
- [`require-secure-credential-storage`](./require-secure-credential-storage.md) - Secure storage

## 📚 References

- [CWE-798: Hard-coded Credentials](https://cwe.mitre.org/data/definitions/798.html)
- [OWASP M1: Improper Credential Usage](https://owasp.org/www-project-mobile-top-10/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
