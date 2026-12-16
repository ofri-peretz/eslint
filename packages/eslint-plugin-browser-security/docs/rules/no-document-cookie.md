---
title: no-document-cookie
description: Disallow writing document.cookie directly
tags: ['security', 'browser', 'cookies', 'storage', 'cwe-1004']
category: security
severity: low
cwe: CWE-1004
autofix: false
---

> **Keywords:** document.cookie, cookie store, cookieStore, HttpOnly, CWE-1004
> **CWE:** [CWE-1004](https://cwe.mitre.org/data/definitions/1004.html)

<!-- @rule-summary -->

Disallow writing document.cookie directly
<!-- @/rule-summary -->

Reports an assignment to `document.cookie`. This rule is part of [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: Strict only**

## Quick Summary

| Aspect            | Details                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-1004](https://cwe.mitre.org/data/definitions/1004.html) (Improper Restriction of Cookie Attributes) |
| **CVSS**          | 3.1 Low                                                                                                  |
| **Auto-Fix**      | None                                                                                                     |
| **Category**      | Security                                                                                                 |

## Vulnerability and Risk

**Vulnerability:** A cookie set from script cannot be `HttpOnly`, and the string API is easy to get wrong (missing `Secure`, `SameSite`, encoding).

**Risk:** Any script on the page, including injected ones, can read and overwrite the cookie.

## Rule Details

Every assignment whose target is `document.cookie` is reported. Reads are fine. Use `cookieStore.set()` or a `Set-Cookie` header.

## Examples

### ❌ Incorrect

```ts
document.cookie = 'theme=dark';
```

### ✅ Correct

```ts
await cookieStore.set('theme', 'dark');
```

## Options

This rule has no options.

## When Not To Use It

When the app has no server and you accept script-readable cookies.

## Related Rules

- [`no-sensitive-cookie-js`](./no-sensitive-cookie-js.md): flags sensitive names only

## Known False Negatives

- **Aliased `document`:** `const d = document; d.cookie = x` is not reported.

## Further Reading

- [MDN: Document.cookie](https://developer.mozilla.org/docs/Web/API/Document/cookie)
- [CWE-1004](https://cwe.mitre.org/data/definitions/1004.html)
