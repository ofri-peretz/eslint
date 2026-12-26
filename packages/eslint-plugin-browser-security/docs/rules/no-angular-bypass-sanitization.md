---
title: no-angular-bypass-sanitization
description: Disallow DomSanitizer.bypassSecurityTrust* on a value that is not a constant
tags: ['security', 'browser', 'angular', 'xss', 'sanitization', 'cwe-79']
category: security
severity: high
cwe: CWE-79
autofix: false
---

> **Keywords:** Angular, DomSanitizer, bypassSecurityTrustHtml, bypassSecurityTrustUrl, XSS, CWE-79
> **CWE:** [CWE-79](https://cwe.mitre.org/data/definitions/79.html)

<!-- @rule-summary -->

Disallow DomSanitizer.bypassSecurityTrust* on a value that is not a constant
<!-- @/rule-summary -->

Reports `bypassSecurityTrustHtml`, `Style`, `Script`, `Url` and `ResourceUrl` called on an Angular `DomSanitizer` with anything but a string constant. This rule is part of [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `error`**

## Quick Summary

| Aspect            | Details                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-79](https://cwe.mitre.org/data/definitions/79.html) (Improper Neutralization of Input in a Web Page) |
| **CVSS**          | 6.1 Medium                                                                                                |
| **Auto-Fix**      | None                                                                                                      |
| **Category**      | Security                                                                                                  |
| **Best For**      | Angular applications                                                                                      |

## Vulnerability and Risk

**Vulnerability:** Angular sanitizes HTML, styles and URLs bound into a template. A `bypassSecurityTrust*` call tells it to stop for that value.

**Risk:** Anything an attacker can reach through the value is written into the page as it is: script, event handlers, `javascript:` URLs.

## Rule Details

The receiver must be a `DomSanitizer` imported from `@angular/platform-browser`: a function or constructor parameter (including `private s: DomSanitizer`), a class field or variable typed `DomSanitizer`, or one initialised with `inject(DomSanitizer)`. A call whose argument is a string literal is not reported, since a constant cannot carry attacker input.

## Examples

### ❌ Incorrect

```ts
import { DomSanitizer } from '@angular/platform-browser';

class Preview {
  constructor(private sanitizer: DomSanitizer) {}
  show(html: string) {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}
```

### ✅ Correct

```ts
class Preview {
  constructor(private sanitizer: DomSanitizer) {}
  logo() {
    return this.sanitizer.bypassSecurityTrustHtml('<b>Interlace</b>');
  }
}
```

```ts
// Bind the value and let Angular sanitize it.
html = userHtml;
```

## Options

This rule has no options.

## When Not To Use It

When the value is built only from constants the code controls and the call site already passes a lint-visible constant.

## Related Rules

- [`no-innerhtml`](./no-innerhtml.md)
- [`no-unsafe-dompurify-config`](./no-unsafe-dompurify-config.md)

## Known False Negatives

- **A sanitizer that is passed around:** a receiver that is an untyped parameter is not known to be a `DomSanitizer`.
- **Constants held in a variable:** `const html = '<b>x</b>'` passed to the call is reported, since only a literal argument is skipped.
- **Aliased methods:** `const trust = this.s.bypassSecurityTrustHtml; trust(x)` is not followed.

## Further Reading

- [Angular security: trusting safe values](https://angular.dev/best-practices/security#trusting-safe-values)
- [CWE-79](https://cwe.mitre.org/data/definitions/79.html)
