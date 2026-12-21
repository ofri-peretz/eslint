---
title: session-regeneration
description: Require req.session.regenerate() before the signed-in user is stored on the session
tags:
  [
    'security',
    'express',
    'session',
    'authentication',
    'session-fixation',
    'cwe-384',
  ]
category: security
severity: high
cwe: CWE-384
owasp: 'A07:2021'
autofix: false
---

> **Keywords:** session fixation, req.session.regenerate, express-session, login, CWE-384, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-384](https://cwe.mitre.org/data/definitions/384.html)  
> **OWASP:** [A07:2021-Identification and Authentication Failures](https://owasp.org/Top10/A07_2021-Identification_and_Authentication_Failures/)

<!-- @rule-summary -->

Require req.session.regenerate() before the signed-in user is stored on the session
<!-- @/rule-summary -->

Detects an Express handler that assigns an identity to `req.session` without calling `req.session.regenerate()` first. This rule is part of [`eslint-plugin-express-security`](https://www.npmjs.com/package/eslint-plugin-express-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                                       |
| ----------------- | ----------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-384](https://cwe.mitre.org/data/definitions/384.html) (Session Fixation) |
| **CVSS**          | 7.5 High                                                                      |
| **Severity**      | High                                                                          |
| **Auto-Fix**      | None                                                                          |
| **Category**      | Security                                                                      |
| **Best For**      | Express apps with their own login handler                                     |

## Vulnerability and Risk

**Vulnerability:** If the session id stays the same across sign-in, an id the attacker planted before sign-in is now bound to the victim's identity.

**Risk:** Account takeover without knowing the password.

## Rule Details

In a file that imports `express`, the rule reports `<req>.session.<key> = <value>` inside a handler whose first parameter is `<req>`, when `<key>` is one of the identity keys and no `<req>.session.regenerate(...)` call precedes it in the same handler. An assignment inside the regenerate callback is nested in the same handler and passes. Assigning `null`, `undefined` or `false` (sign-out) is not reported. Passport's `req.login()` is not reported because passport 0.6 and later regenerates the session itself.

## Examples

### ❌ Incorrect

```ts
app.post('/login', (req, res) => {
  req.session.userId = user.id;
  res.end();
});
```

### ✅ Correct

```ts
app.post('/login', (req, res) => {
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user.id;
    res.end();
  });
});
```

## Options

| Option         | Type       | Default                                                                                                   | Description                                                         |
| -------------- | ---------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `identityKeys` | `string[]` | `["user","userId","uid","account","accountId","isAuthenticated","authenticated","isLoggedIn","loggedIn"]` | The `req.session` keys that mean "signed in". Replaces the default. |

`express-session` stores any key, so the keys that mean "signed in" are the app's choice. Set `identityKeys` to the ones yours uses.

## When Not To Use It

When sign-in goes through a library that regenerates the session for you and your handlers never assign identity keys directly.

## Related Rules

- [`no-session-cookies-on-static-assets`](./no-session-cookies-on-static-assets.md): session mount order
- [`no-insecure-cookie-options`](./no-insecure-cookie-options.md): cookie flags

## Known False Negatives

- **Identity stored through a helper:** `setUser(req, user)` hides the assignment from this file.
- **Keys outside `identityKeys`:** an identity under an unlisted key is not recognised until it is configured.
- **Conditional regeneration:** `if (cond) req.session.regenerate(cb)` followed by an identity assignment passes even when `cond` can be false. The rule does not perform control-flow analysis.

## Further Reading

- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#renew-the-session-id-after-any-privilege-level-change)
- [CWE-384](https://cwe.mitre.org/data/definitions/384.html)
