---
title: no-directive-injection
description: Detects directive injection vulnerabilities in template systems
tags: ['security', 'core']
category: security
severity: critical
cwe: CWE-94
autofix: false
---

> **Keywords:** directive injection, CWE-94, template injection, Angular, Vue, React, SSTI, XSS

<!-- @rule-summary -->
Detects directive injection vulnerabilities in template systems
<!-- @/rule-summary -->

**CWE:** [CWE-74](https://cwe.mitre.org/data/definitions/74.html)  
**OWASP Mobile:** [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/)

Detects directive injection vulnerabilities in template systems. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding).

💼 This rule is set to **error** in the `recommended` config.

## Quick Summary

| Aspect            | Details                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-94](https://cwe.mitre.org/data/definitions/94.html) (Code Injection), [CWE-96](https://cwe.mitre.org/data/definitions/96.html) (SSTI) |
| **Severity**      | High (CVSS 8.8)                                                                                                                            |
| **Auto-Fix**      | 💡 Suggestions available                                                                                                                   |
| **Category**   | Security |

## Vulnerability and Risk

**Vulnerability:** Directive injection (specifically in frameworks like Angular or Vue) occurs when user-controlled attributes can modify the structure or behavior of the DOM in unexpected ways, potentially leading to Client-Side Template Injection (CSTI) or XSS.

**Risk:** Attackers can inject malicious directives to execute arbitrary JavaScript code within the victim's session, bypass framework security controls, or manipulate the application's view and logic.

## Rule Details

Directive injection occurs when user input is used to inject malicious directives into template systems (Angular, Vue, React, etc.). Attackers can:

- Execute arbitrary JavaScript code
- Manipulate the DOM and steal user data
- Perform cross-site scripting (XSS) attacks
- Bypass Content Security Policy (CSP)

### Why This Matters

| Issue                 | Impact                      | Solution                 |
| --------------------- | --------------------------- | ------------------------ |
| 💻 **Code Execution** | Full application compromise | Use static directives    |
| 🎭 **XSS**            | User session hijacking      | Sanitize template input  |
| 🔓 **CSP Bypass**     | Security control evasion    | Validate directive names |

## Examples

### ❌ Incorrect

```tsx
element.innerHTML = userInput;
element.outerHTML = userInput; // parsed as markup, same sink
```

### ✅ Correct

```typescript
// Use hardcoded directive names
<div onClick={handleClick} />

// Sanitize HTML before rendering
import DOMPurify from 'dompurify';
<div dangerouslySetInnerHTML={{__html: DOMPurify.sanitize(userHtml)}} />

// Use trusted templates only
const template = trustedTemplates[templateId];
this.compile(template);

// Validate directive names against whitelist
const allowedDirectives = ['onClick', 'onChange', 'onSubmit'];
if (allowedDirectives.includes(directive)) {
  <div {...{[directive]: value}} />
}
```

## Configuration

```javascript
{
  rules: {
    'secure-coding/no-directive-injection': ['error', {
      userInputVariables: ['req', 'request', 'body', 'query', 'params'],
      trustedSanitizers: ['sanitizeDirective']
    }]
  }
}
```

## Options

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `userInputVariables` | `string[]` | `["req","request","body","query","params","input","data","userInput"]` | Variable names treated as user-controlled input |
| `trustedSanitizers` | `string[]` | `[]` | Additional function names to consider as template sanitizers |
| `trustedAnnotations` | `string[]` | `[]` | Additional JSDoc annotations to consider as safe markers |
| `strictMode` | `boolean` | `false` | Disable all false positive detection (strict mode) |

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
🔒 CWE-94 OWASP:A05 CVSS:9.8 | Code Injection detected | CRITICAL [SOC2,PCI-DSS,ISO27001]
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A05_2021/
```

### Message Components

| Component | Purpose | Example |
| :--- | :--- | :--- |
| **Risk Standards** | Security benchmarks | [CWE-94](https://cwe.mitre.org/data/definitions/94.html) [OWASP:A05](https://owasp.org/Top10/A05_2021-Injection/) [CVSS:9.8](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description** | Specific vulnerability | `Code Injection detected` |
| **Severity & Compliance** | Impact assessment | `CRITICAL [SOC2,PCI-DSS,ISO27001]` |
| **Fix Instruction** | Actionable remediation | `Follow the remediation steps below` |
| **Technical Truth** | Official reference | [OWASP Top 10](https://owasp.org/Top10/A05_2021-Injection/) |

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Query from Variable

**Why**: Query strings from variables not traced.

```typescript
// ❌ NOT DETECTED - Query from variable
const query = `SELECT * FROM users WHERE id = ${userId}`;
db.execute(query);
```

**Mitigation**: Always use parameterized queries.

### Custom Query Builders

**Why**: Custom ORM/query builders not recognized.

```typescript
// ❌ NOT DETECTED - Custom builder
customQuery.where(userInput).execute();
```

**Mitigation**: Review all query builder patterns.

### Template Engines

**Why**: Template-based queries not analyzed.

```typescript
// ❌ NOT DETECTED - Template
executeTemplate('query.sql', { userId });
```

**Mitigation**: Validate all template variables.

## When Not To Use It

- **Code that only handles markup you wrote.** A script that builds static HTML or compiles templates read from your own repo never mixes in outside input.
- **Generated or vendored code.** You do not edit it, so a report there cannot be acted on. Exclude those paths in your ESLint config.
- **Test files.** Tests often feed `innerHTML` or `Handlebars.compile` a fixture on purpose. Turn the rule off for the test folder only.

Prefer a single-line disable with a reason over turning the rule off everywhere:

```js
// eslint-disable-next-line secure-coding/no-directive-injection -- html comes from our own build step
element.innerHTML = renderedDocs;
```

If a user can influence the value, do not disable the rule. Sanitize the HTML first.

## Further Reading

- **[Angular Security](https://angular.io/guide/security)** - Angular security best practices
- **[React XSS Prevention](https://reactjs.org/docs/introducing-jsx.html#jsx-prevents-injection-attacks)** - React security
- **[CWE-94](https://cwe.mitre.org/data/definitions/94.html)** - Code injection documentation
- **[OWASP Injection](https://owasp.org/www-project-top-ten/2017/A1_2017-Injection)** - OWASP Top 10 Injection

## Related Rules

- [`no-unsanitized-html`](./no-unsanitized-html.md) - XSS via innerHTML
- [`detect-eval-with-expression`](./detect-eval-with-expression.md) - Code injection via eval