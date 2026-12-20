---
title: no-disabled-template-escaping
description: Disallows assigning `false` to `escapeMarkup`, which disables template HTML auto-escaping (CWE-79)
tags: ['security', 'core']
category: security
severity: medium
cwe: CWE-79
autofix: false
---

> **Keywords:** XSS, cross-site scripting, escapeMarkup, template auto-escaping, Mustache, HTML escaping, CWE-79, eslint-plugin-security, detect-disable-mustache-escape

<!-- @rule-summary -->

Disallows assigning `false` to `escapeMarkup`, which disables template HTML auto-escaping (CWE-79)
<!-- @/rule-summary -->

**CWE:** [CWE-79](https://cwe.mitre.org/data/definitions/79.html)
**OWASP:** [A03:2021 — Injection](https://owasp.org/Top10/A03_2021-Injection/)

Auto-escaping is the XSS defence of a template engine, and `escapeMarkup = false` turns it
off for every template at once. This rule is part of
[`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding),
and is the drop-in for `eslint-plugin-security`'s `detect-disable-mustache-escape`.

## Quick Summary

| Aspect            | Details                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-79](https://cwe.mitre.org/data/definitions/79.html) (Cross-site Scripting) |
| **Severity**      | Medium (CVSS 6.1)                                                               |
| **Auto-Fix**      | ❌ No — whether a template needs raw HTML is a design decision, not a rewrite   |
| **Category**      | Security                                                                        |

## Vulnerability and Risk

**Vulnerability:** With `escapeMarkup` on, a template engine turns `<script>` in a value
into the text `&lt;script&gt;`. With it `false`, every interpolated value is written into
the page as HTML.

**Risk:** One user-controlled value in any template rendered by that engine becomes
stored or reflected cross-site scripting. The setting is made once, usually in setup
code, so no review of an individual template ever sees it.

## Rule Details

Reports the JavaScript-side switches that turn a template engine's HTML escaping off:

| Engine     | Reported                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| mustache   | `view.escapeMarkup = false` (also `view['escapeMarkup']`, ``view[`escapeMarkup`]``, `&&=`, `??=`)            |
| swig       | `swig.setDefaults({ autoescape: false })`, `new swig.Swig({ autoescape: false })`                            |
| nunjucks   | `nunjucks.configure(path, { autoescape: false })`, `new nunjucks.Environment(loader, { autoescape: false })` |
| Handlebars | `Handlebars.compile(src, { noEscape: true })`, `precompile(src, { noEscape: true })`                         |

An options object declared once (`const opts = { autoescape: false }`) and then passed to
one of those calls is reported at the property. `env.opts.autoescape = false` is reported
as an assignment.

EJS (`<%-`) and Pug (`!=`) switch escaping off inside the template file, in syntax ESLint
never parses, so no JavaScript rule can see them.

It does not report:

- a bare variable named `escapeMarkup` — it is not an option on anything;
- `escapeMarkup = true`, `autoescape: true`, `noEscape: false`, or any value other than
  the literal that disables escaping (the string `'false'` is truthy);
- `autoescape: false` or `noEscape: true` in an object that is not passed to one of the
  engine calls above (`render(page, { autoescape: false })`);
- `view[escapeMarkup] = false` where `escapeMarkup` is a variable — which property that
  writes is decided at runtime;
- a comparison such as `view.escapeMarkup === false`.

## Examples

### ❌ Incorrect

```js
a.escapeMarkup = false;
view['escapeMarkup'] = false;
this.options.escapeMarkup = false;
swig.setDefaults({ autoescape: false });
nunjucks.configure('views', { autoescape: false });
Handlebars.compile(source, { noEscape: true });
```

### ✅ Correct

```js
// Leave auto-escaping on.
view.escapeMarkup = true;

// Render the one trusted, sanitized fragment through the engine's raw-output
// syntax (for example a triple mustache) instead of disabling escaping globally.
```

## Options

This rule has no options.

## Error Message Format

```
🔒 CWE-79 OWASP:A05-Injection CVSS:6.1 | escapeMarkup turns off the template engine's HTML escaping, so it renders every interpolated value as raw HTML. One user-controlled value in any template is then a cross-site scripting vulnerability. | MEDIUM [SOC2,PCI-DSS,GDPR,ISO27001]
   Fix: Remove the option and keep auto-escaping on. Render trusted HTML through the template engine's explicit raw-output syntax at the one site that needs it, after sanitizing it. | https://cwe.mitre.org/data/definitions/79.html
```

## Known False Negatives

### An options object that reaches the engine another way

**Why**: The object is matched when it is passed to the engine call or declared once as a
`const` that is. A spread (`{ ...base }`), a function returning the options, or an object
built across several statements is not followed.

**Mitigation**: Keep engine configuration in one reviewed module.

### A falsy value other than `false`

**Why**: `x.escapeMarkup = 0`, `= null` or `= !1` disables escaping in an engine that
tests the option for truthiness, but whether a given engine does is not visible in the
AST.

**Mitigation**: Write the option as a boolean.

### The key held in a variable

**Why**: `const k = 'escapeMarkup'; x[k] = false` names the property only at runtime.

**Mitigation**: Accepted; the rule does not do data-flow.

## When Not To Use It

- **Templates that render only text you wrote.** A script that builds a static page or an email from your own strings, with no outside input in any template, has nothing to escape.
- **Engines used for non-HTML output.** If you render plain text, Markdown or a config file, HTML escaping would corrupt the output. Disable the rule on that one engine setup.
- **Test files.** Tests may turn escaping off to check the raw output. Turn the rule off for the test folder only.

Prefer a single-line disable with a reason over turning the rule off everywhere:

```js
// eslint-disable-next-line secure-coding/no-disabled-template-escaping -- renders plain-text email, no HTML
swig.setDefaults({ autoescape: false });
```

If any template can show a user's value as HTML, do not disable the rule. Keep escaping on.

## Further Reading

- **[CWE-79](https://cwe.mitre.org/data/definitions/79.html)** — Improper Neutralization of Input During Web Page Generation
- **[OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)**

## Related Rules

- [`no-template-injection`](./no-template-injection.md) — user input used as the template itself
