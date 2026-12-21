---
title: no-session-cookies-on-static-assets
description: Disallow mounting session middleware before the static file middleware
tags: ['security', 'express', 'session', 'cache', 'cwe-524']
category: security
severity: low
cwe: CWE-524
owasp: 'A05:2021'
autofix: false
---

> **Keywords:** express-session, cookie-session, express.static, serve-static, Set-Cookie, CDN cache, CWE-524, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-524](https://cwe.mitre.org/data/definitions/524.html)  
> **OWASP:** [A05:2021-Security Misconfiguration](https://owasp.org/Top10/A05_2021-Security_Misconfiguration/)

<!-- @rule-summary -->

Disallow mounting session middleware before the static file middleware
<!-- @/rule-summary -->

Detects `app.use(session(...))` mounted before `app.use(express.static(...))` on the same app. This rule is part of [`eslint-plugin-express-security`](https://www.npmjs.com/package/eslint-plugin-express-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-524](https://cwe.mitre.org/data/definitions/524.html) (Cache Containing Sensitive Information) |
| **CVSS**          | 3.7 Low                                                                                             |
| **Severity**      | Low                                                                                                 |
| **Auto-Fix**      | None                                                                                                |
| **Category**      | Security                                                                                            |
| **Best For**      | Express apps served behind a CDN or shared cache                                                    |

## Vulnerability and Risk

**Vulnerability:** Express runs middleware in mount order. A session middleware mounted first runs for static files too, so every image, script and stylesheet response carries a `Set-Cookie` header.

**Risk:** A shared cache that stores one of those responses stores the session cookie with it and can hand it to another visitor. Even when caches strip it, static files stop being cacheable and every asset request creates a session in the store.

## Rule Details

The session factory is the default export of `express-session` or `cookie-session`. The static factory is `express.static` or the default export of `serve-static`. Both are recognised by their import, not by their local name. The rule reports a session mount with no path argument that comes before a static mount on the same app.

## Examples

### ❌ Incorrect

```ts
import express from 'express';
import session from 'express-session';
const app = express();
app.use(session({ secret: process.env.SESSION_SECRET }));
app.use(express.static('public'));
```

### ✅ Correct

```ts
import express from 'express';
import session from 'express-session';
const app = express();
app.use(express.static('public'));
app.use(session({ secret: process.env.SESSION_SECRET }));
```

```ts
app.use('/api', session({ secret: process.env.SESSION_SECRET }));
app.use(express.static('public'));
```

## Options

This rule has no options.

## When Not To Use It

When every response of the app is dynamic and the static middleware only serves a few files you accept sessions on.

## Related Rules

- [`no-insecure-cookie-options`](./no-insecure-cookie-options.md): cookie flags
- [`session-regeneration`](./session-regeneration.md): session fixation at sign-in

## Known False Negatives

- **Mounts split across files:** the rule reads one file, so a session mounted in one module and static files in another are not compared.
- **Session through a router:** `router.use(session())` is compared with static mounts on the same `router` only.
- **Both middlewares in one call:** `app.use(session(), express.static('public'))` runs the session first but is not reported; only a session mounted alone is.

## Further Reading

- [Serving static files in Express](https://expressjs.com/en/starter/static-files.html)
- [CWE-524](https://cwe.mitre.org/data/definitions/524.html)
