---
title: no-x-powered-by-header
description: Disallow an Express app that still sends the X-Powered-By header
tags: ['security', 'express', 'headers', 'information-disclosure', 'cwe-200']
category: security
severity: low
cwe: CWE-200
owasp: 'A05:2021'
autofix: false
---

> **Keywords:** X-Powered-By, x-powered-by, express, helmet, hidePoweredBy, fingerprinting, CWE-200, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-200](https://cwe.mitre.org/data/definitions/200.html)  
> **OWASP:** [A05:2021-Security Misconfiguration](https://owasp.org/Top10/A05_2021-Security_Misconfiguration/)

<!-- @rule-summary -->

Disallow an Express app that still sends the X-Powered-By header
<!-- @/rule-summary -->

Detects `const app = express()` where nothing in the file turns off `X-Powered-By: Express`. This rule is part of [`eslint-plugin-express-security`](https://www.npmjs.com/package/eslint-plugin-express-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-200](https://cwe.mitre.org/data/definitions/200.html) (Exposure of Sensitive Information) |
| **CVSS**          | 3.7 Low                                                                                        |
| **Severity**      | Low (fingerprinting aid)                                                                       |
| **Auto-Fix**      | None                                                                                           |
| **Category**      | Security                                                                                       |
| **Best For**      | Express apps that are directly reachable                                                       |

## Vulnerability and Risk

**Vulnerability:** Express sends `X-Powered-By: Express` on every response unless told not to.

**Risk:** Scanners use the header to pick which known Express exploits to try, and it tells an attacker the stack for free.

## Rule Details

An app is `const x = express()` with `express` bound to the `express` package. It is handled when the same file does one of:

- `x.disable('x-powered-by')` (any letter case)
- `x.set('x-powered-by', false)`
- mounts `helmet()` or `helmet.hidePoweredBy()` with removal left on

`helmet({ xPoweredBy: false })` and `helmet({ hidePoweredBy: false })` keep the header and do not count; that exact case is also reported by [`no-disabled-helmet-protections`](./no-disabled-helmet-protections.md).

## Examples

### ❌ Incorrect

```ts
import express from 'express';
const app = express();
app.listen(3000);
```

### ✅ Correct

```ts
import express from 'express';
const app = express();
app.disable('x-powered-by');
```

```ts
import express from 'express';
import helmet from 'helmet';
const app = express();
app.use(helmet());
```

## Options

This rule has no options.

## When Not To Use It

When a reverse proxy strips the header and you accept that the code does not say so.

## Related Rules

- [`no-disabled-helmet-protections`](./no-disabled-helmet-protections.md): reports `helmet({ xPoweredBy: false })`
- [`require-helmet`](./require-helmet.md): requires helmet at all

## Known False Negatives

- **App created in one file, configured in another:** the rule reads one file, so an app handed to a setup module is reported unless that file also handles it.
- **A `helmet()` mounted on a different app** counts for every app in the file.

## Further Reading

- [Express security best practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [CWE-200](https://cwe.mitre.org/data/definitions/200.html)
