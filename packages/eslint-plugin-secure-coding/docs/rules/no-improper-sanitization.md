---
title: no-improper-sanitization
description: Detects improper sanitization of user input
tags: ['security', 'core']
category: security
severity: medium
cwe: CWE-116
autofix: false
---

> **Keywords:** improper sanitization, CWE-116, CWE-79, XSS, encoding, escaping, security

<!-- @rule-summary -->

Detects improper sanitization of user input
<!-- @/rule-summary -->

**CWE:** [CWE-20](https://cwe.mitre.org/data/definitions/20.html)  
**OWASP Mobile:** [M4: Insufficient Input/Output Validation](https://owasp.org/www-project-mobile-top-10/)

Detects improper sanitization of user input. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding).

💼 This rule is set to **error** in the `recommended` config.

## Quick Summary

| Aspect            | Details                                                                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-116](https://cwe.mitre.org/data/definitions/116.html) (Improper Encoding), [CWE-79](https://cwe.mitre.org/data/definitions/79.html) (XSS) |
| **Severity**      | High (CVSS 7.5)                                                                                                                                |
| **Auto-Fix**      | 💡 Suggestions available                                                                                                                       |
| **Category**      | Security                                                                                                                                       |

## Value & investment case

> Why this rule pays for itself. Framework: [`cicd-impact/philosophy.md`](../../../../cicd-impact/philosophy.md).

| Dimension                    | Value                                                                                                                                                                                                                               |
| :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **CWE**                      | [CWE-79](https://cwe.mitre.org/data/definitions/79.html) — Cross-site Scripting (XSS) + [CWE-116](https://cwe.mitre.org/data/definitions/116.html) (Improper Encoding)                                                              |
| **Feedback-loop tier**       | Editor / pre-commit (sub-second) — cheapest layer per the [feedback-loop hierarchy](../../../../cicd-impact/philosophy.md#the-feedback-loop-hierarchy--why-a-high-end-static-analyzer-is-the-highest-leverage-investment)           |
| **Defensive-layer leverage** | ~10× cheaper than unit-test · ~1,000× cheaper than production rollback · 10,000+× cheaper than customer disclosure ([cost-ratio anchors](../../../../cicd-impact/philosophy.md#deliverability-axis--quality-risk-and-ma-diligence)) |
| **Niche relevance**          | **Critical:** B2C, marketplaces, B2B SaaS (any frontend surface) · **High:** fintech (admin/back-office UI), healthtech (patient portals) · **Medium:** infra/devtools                                                              |
| **Investor-frame impact**    | XSS is the most-cited OWASP Top-10 issue. Session hijacking → user-data exposure → mandatory disclosure. For B2C orgs, an XSS incident is a brand event with churn impact; for B2B, it's an enterprise-customer disclosure cycle.   |

**Read also:** [`philosophy.md` §investor-frame](../../../../cicd-impact/philosophy.md#the-investor-frame--engineering-efficiency-as-a-portfolio-metric) · [`niche-presets.json`](../../../../cicd-impact/data/niche-presets.json) · [`analyzer-evaluation-framework.md`](../../../../cicd-impact/analyzer-evaluation-framework.md)

## Vulnerability and Risk

**Vulnerability:** Improper sanitization occurs when user input is treated as safe without removing or encoding potentially dangerous characters (like HTML tags or script injection vectors) before using it in a sensitive context (like rendering in a browser or executing as code).

**Risk:** This leads to Cross-Site Scripting (XSS), where attackers can inject malicious scripts to steal sessions, redirect users, or deface websites. It can also lead to other injection attacks depending on the context (e.g., SQL injection, Command injection).

## Rule Details

Improper sanitization occurs when user input is not properly cleaned before use in sensitive contexts. This can lead to:

- Cross-site scripting (XSS) attacks
- SQL/NoSQL injection
- Command injection
- Header injection

### Why This Matters

| Issue            | Impact                   | Solution                      |
| ---------------- | ------------------------ | ----------------------------- |
| 🎭 **XSS**       | Session hijacking        | Use context-aware encoding    |
| 💉 **Injection** | Data breach              | Use proper escaping functions |
| 🔓 **Bypass**    | Security control evasion | Defense in depth              |

### Angular sanitizer bypass

`DomSanitizer.bypassSecurityTrustHtml`, `bypassSecurityTrustScript`, `bypassSecurityTrustStyle`,
`bypassSecurityTrustUrl` and `bypassSecurityTrustResourceUrl` switch Angular's sanitizer off for one value (CWE-79).
They are reported when the argument is not a constant. Text the developer typed is trusted: a string literal, a template
literal with no substitutions, a concatenation of literals, a `const` bound to one of those, and the output of a
sanitizer (`DOMPurify.sanitize(x)`, `sanitizer.sanitize(SecurityContext.HTML, x)`, `escapeHtml(x)`).

```ts
this.html = this.sanitizer.bypassSecurityTrustHtml(query); // reported
this.html = this.sanitizer.bypassSecurityTrustHtml(DOMPurify.sanitize(query)); // fine
this.html = this.sanitizer.bypassSecurityTrustHtml('<b>Welcome</b>'); // fine
```

### HTML built with a template literal

`send`, `write` and `end` on a response are reported when a template literal puts an unescaped value into HTML. The
response has to come from a parameter of the enclosing function, so a file stream or `process.stdout` is not reported.

```ts
app.get('/', (req, res) => {
  res.send(`<h1>${req.query.name}</h1>`); // reported
  res.send(`<h1>${escapeHtml(req.query.name)}</h1>`); // fine
  res.send(`Hello ${req.query.name}`); // fine: no HTML in the text
});
```

A helper of your own counts as an escaper when it is in the same file and writes `&lt;` or replaces every `<`. For an imported helper, add its
name to `trustedSanitizers`.

### HTML built in a variable

A variable declared inside a function is followed from where the HTML is joined to `send`, `write` or `end`:

```ts
app.get('/', (req, res) => {
  let page = '<h1>';
  page += req.query.name;
  res.end(page); // reported

  const safe = '<h1>' + escapeHtml(req.query.name);
  res.end(safe); // fine
});
```

A parameter that is used as it is (`function show(res, title) { … }`) is not reported on this path, because its origin cannot be seen.

## Examples

### ❌ Incorrect

```typescript
element.innerHTML = userInput.replace(/</g, '&lt;');
```

### ✅ Correct

```typescript
// Use DOMPurify for HTML
import DOMPurify from 'dompurify';
element.innerHTML = DOMPurify.sanitize(userInput);

// Context-aware encoding
import { encodeForHTML, encodeForJavaScript } from 'safe-encoder';
const htmlSafe = encodeForHTML(userInput);
const jsSafe = encodeForJavaScript(userInput);

// Use proper escaping libraries
import { escape } from 'html-escaper';
const safeHtml = escape(userInput);

// Use parameterized queries (not string escaping)
db.query('SELECT * FROM users WHERE name = ?', [userInput]);
```

## Configuration

```javascript
{
  rules: {
    'secure-coding/no-improper-sanitization': ['error', {
      safeSanitizers: ['DOMPurify.sanitize', 'escape', 'encodeForHTML'],
      dangerousChars: ['<', '>', '"', "'", '&'],
      safeSanitizers: ['DOMPurify.sanitize', 'escapeHtml']
    }]
  }
}
```

## Options

| Option               | Type       | Default                                                                        | Description                                                 |
| -------------------- | ---------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `safeSanitizers`     | `string[]` | `["DOMPurify.sanitize","he.encode","encodeURIComponent","encodeURI","escape"]` | Sanitizer calls treated as sufficient                       |
| `dangerousChars`     | `string[]` | `["<",">","\"","'","&"]`                                                       | Characters a sanitizer is expected to handle                |
| `contexts`           | `string[]` | `["html","url","sql","command","javascript","css"]`                            | Output contexts checked for a context-appropriate sanitizer |
| `trustedSanitizers`  | `string[]` | `[]`                                                                           | Additional function names to consider as sanitizers         |
| `trustedAnnotations` | `string[]` | `[]`                                                                           | Additional JSDoc annotations to consider as safe markers    |
| `strictMode`         | `boolean`  | `false`                                                                        | Disable all false positive detection (strict mode)          |

## Error Message Format

```
🔒 CWE-116 OWASP:A03-Injection CVSS:7.5 | Improper Sanitization | HIGH [SOC2,PCI-DSS]
   Fix: Use DOMPurify.sanitize() or context-aware encoding | https://cwe.mitre.org/...
```

## Where an escaper's output goes

A quote needs escaping only where it can end an attribute value. A `& < >` helper that is a function of its own is not reported when the file also ships a helper that escapes the quote, and the file never calls the text helper inside a tag (`<a href="${escapeText(url)}">`). A constant string inside `res.json({...})` is not markup (the response is `application/json`), and a constant inside `new Command({...})` configures the object being built. Dangerous markup, a string concatenated with request data, and a text escaper called inside a tag keep reporting.

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Values from Variables

**Why**: Values stored in variables are not traced, except HTML sent with `send`, `write` or `end` (see above).

```typescript
// ❌ NOT DETECTED - Value from variable
const value = userInput;
dangerousOperation(value);
```

**Mitigation**: Validate all user inputs.

### Wrapper Functions

**Why**: Custom wrappers not recognized.

```typescript
// ❌ NOT DETECTED - Wrapper
myWrapper(userInput); // Uses dangerous API internally
```

**Mitigation**: Apply rule to wrapper implementations.

### Dynamic Invocation

**Why**: Dynamic calls not analyzed.

```typescript
// ❌ NOT DETECTED - Dynamic
obj[method](userInput);
```

**Mitigation**: Avoid dynamic method invocation.

## When Not To Use It

- **Code that does not put text into markup.** A `.replace(/</g, ...)` that cleans text for a log file or a plain-text report is not an HTML sanitizer. Disable the rule on that line.
- **A reviewed escaping helper that is the one place escaping happens.** If that file is the project's own escaper and has its own tests, report-by-report disables there are fine. Better still, name it in `trustedSanitizers` so callers are not reported.
- **Test files.** Tests for a sanitizer feed it bad input on purpose. Turn the rule off for the test folder only.

Prefer a single-line disable with a reason over turning the rule off everywhere:

```js
// eslint-disable-next-line secure-coding/no-improper-sanitization -- cleans text for a plain-text log, not HTML
const line = userInput.replace(/</g, '');
```

If the value ends up in HTML, a URL, a query or a command, do not disable the rule. Use `DOMPurify.sanitize` or a context-aware encoder.

## Further Reading

- **[OWASP XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)** - XSS prevention cheat sheet
- **[CWE-116](https://cwe.mitre.org/data/definitions/116.html)** - Improper encoding
- **[DOMPurify](https://github.com/cure53/DOMPurify)** - HTML sanitization library

## Related Rules

- [`no-unsanitized-html`](./no-unsanitized-html.md) - XSS via innerHTML
- [`no-unescaped-url-parameter`](./no-unescaped-url-parameter.md) - URL parameter injection
