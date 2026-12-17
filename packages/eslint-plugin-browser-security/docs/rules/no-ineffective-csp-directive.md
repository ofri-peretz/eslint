---
title: no-ineffective-csp-directive
description: Disallow CSP directives that a meta tag ignores
tags: ['security', 'browser', 'csp', 'headers', 'cwe-693']
category: security
severity: low
cwe: CWE-693
autofix: false
---

> **Keywords:** Content-Security-Policy, meta, frame-ancestors, report-uri, report-to, sandbox, CWE-693
> **CWE:** [CWE-693](https://cwe.mitre.org/data/definitions/693.html)

<!-- @rule-summary -->

Disallow CSP directives that a meta tag ignores
<!-- @/rule-summary -->

Reports `frame-ancestors`, `report-uri`, `report-to` and `sandbox` in a CSP delivered through a `<meta http-equiv>` tag. This rule is part of [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-693](https://cwe.mitre.org/data/definitions/693.html) (Protection Mechanism Failure) |
| **CVSS**          | 3.7 Low                                                                                   |
| **Auto-Fix**      | None                                                                                      |
| **Category**      | Security                                                                                  |

## Vulnerability and Risk

**Vulnerability:** Browsers ignore these four directives in a meta CSP; they work only in the HTTP header.

**Risk:** The page looks protected from framing and reports nothing.

## Rule Details

Checked on `<meta httpEquiv="Content-Security-Policy">` in JSX and on DOM `httpEquiv`/`content` assignments and `setAttribute`. Directive names are matched case-insensitively.

## Examples

### ❌ Incorrect

```ts
<meta httpEquiv="Content-Security-Policy" content="frame-ancestors 'none'" />;
```

### ✅ Correct

```ts
<meta httpEquiv="Content-Security-Policy" content="default-src 'self'" />;
```

## Options

This rule has no options.

## When Not To Use It

Never; the directive does nothing there.

## Related Rules

- [`no-innerhtml`](./no-innerhtml.md)

## Known False Negatives

- **Policy built in a variable** is not followed.

## Further Reading

- [MDN: CSP via meta](https://developer.mozilla.org/docs/Web/HTTP/Guides/CSP)
- [CWE-693](https://cwe.mitre.org/data/definitions/693.html)
