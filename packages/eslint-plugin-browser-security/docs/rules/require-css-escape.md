---
title: require-css-escape
description: Require CSS.escape for dynamic parts of a CSS selector
tags: ['security', 'browser', 'css', 'injection', 'cwe-74']
category: security
severity: low
cwe: CWE-74
autofix: false
---

> **Keywords:** CSS.escape, querySelector, querySelectorAll, matches, closest, selector injection, CWE-74
> **CWE:** [CWE-74](https://cwe.mitre.org/data/definitions/74.html)

<!-- @rule-summary -->

Require CSS.escape for dynamic parts of a CSS selector
<!-- @/rule-summary -->

Reports a dynamic part of a selector passed to `querySelector`, `querySelectorAll`, `matches` or `closest` that is not wrapped in `CSS.escape()`. This rule is part of [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                              |
| ----------------- | -------------------------------------------------------------------- |
| **CWE Reference** | [CWE-74](https://cwe.mitre.org/data/definitions/74.html) (Injection) |
| **CVSS**          | 4.3 Medium                                                           |
| **Auto-Fix**      | None                                                                 |
| **Category**      | Security                                                             |

## Vulnerability and Risk

**Vulnerability:** An id or class name with `"`, `]` or a space changes the selector, or throws.

**Risk:** A crafted value selects other elements, or breaks the page.

## Rule Details

Every non-literal part of a template literal or `+` chain must be a `CSS.escape(…)` call. Only the call's shape is checked, so `other.escape(x)` is reported. A bare variable argument is not reported.

## Examples

### ❌ Incorrect

```ts
document.querySelector(`#${id}`);
```

### ✅ Correct

```ts
document.querySelector(`#${CSS.escape(id)}`);
```

## Options

This rule has no options.

## When Not To Use It

Selectors built only from values you control.

## Related Rules

- [`no-innerhtml`](./no-innerhtml.md)

## Known False Negatives

- **A selector passed through a variable** is not followed.

## Further Reading

- [MDN: CSS.escape()](https://developer.mozilla.org/docs/Web/API/CSS/escape_static)
- [CWE-74](https://cwe.mitre.org/data/definitions/74.html)
