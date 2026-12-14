---
title: no-javascript-url
description: Disallow javascript: URLs in navigation and URL attributes
tags: ['security', 'browser', 'xss', 'url', 'cwe-79']
category: security
severity: medium
cwe: CWE-79
autofix: false
---

> **Keywords:** javascript:, javascript URL, href, location, window.open, XSS, CWE-79
> **CWE:** [CWE-79](https://cwe.mitre.org/data/definitions/79.html)

<!-- @rule-summary -->

Disallow javascript: URLs in navigation and URL attributes
<!-- @/rule-summary -->

Reports a static `javascript:` URL in JSX URL attributes, DOM URL properties, `setAttribute`, `location.assign/replace` and `window.open`. This rule is part of [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-79](https://cwe.mitre.org/data/definitions/79.html) (Cross-site Scripting) |
| **CVSS**          | 6.1 Medium                                                                      |
| **Auto-Fix**      | None                                                                            |
| **Category**      | Security                                                                        |

## Vulnerability and Risk

**Vulnerability:** A `javascript:` URL runs its body as script in the page when followed.

**Risk:** It is an eval sink that CSP without `unsafe-inline` blocks, and a habit that turns into injection when part of the string becomes dynamic.

## Rule Details

The string is normalised the way browsers do (leading control characters and spaces dropped, tab and newline removed, case ignored) before the scheme check, so a value like `JaVa\tScript:` with a leading space is reported. `str.replace('javascript:', '')` is not a sink and is not reported.

## Examples

### ❌ Incorrect

```ts
a.href = 'javascript:void(0)';
```

### ✅ Correct

```ts
button.addEventListener('click', onClick);
```

## Options

This rule has no options.

## When Not To Use It

Bookmarklet generators, where the URL is the product.

## Related Rules

- [`no-eval`](./no-eval.md)
- [`no-innerhtml`](./no-innerhtml.md)

## Known False Negatives

- **Dynamic strings:** `'java' + 'script:' + x` is not reported.

## Further Reading

- [MDN: javascript: URLs](https://developer.mozilla.org/docs/Web/URI/Reference/Schemes/javascript)
- [CWE-79](https://cwe.mitre.org/data/definitions/79.html)
