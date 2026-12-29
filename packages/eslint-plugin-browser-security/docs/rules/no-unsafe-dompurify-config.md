---
title: no-unsafe-dompurify-config
description: Disallow a DOMPurify configuration that re-enables script, event handlers or javascript - URLs
tags: ['security', 'browser', 'xss', 'dompurify', 'sanitization', 'cwe-79']
category: security
severity: high
cwe: CWE-79
autofix: false
---

> **Keywords:** DOMPurify, sanitize, ALLOW_UNKNOWN_PROTOCOLS, SANITIZE_DOM, ADD_TAGS, ADD_ATTR, XSS, CWE-79
> **CWE:** [CWE-79](https://cwe.mitre.org/data/definitions/79.html)

<!-- @rule-summary -->

Disallow a DOMPurify configuration that re-enables script, event handlers or javascript: URLs
<!-- @/rule-summary -->

Reports a DOMPurify option that gives back what the sanitizer exists to remove. This rule is part of [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `error`**

## Quick Summary

| Aspect            | Details                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-79](https://cwe.mitre.org/data/definitions/79.html) (Improper Neutralization of Input in a Web Page) |
| **CVSS**          | 6.1 Medium                                                                                                |
| **Auto-Fix**      | None                                                                                                      |
| **Category**      | Security                                                                                                  |
| **Best For**      | Code that sanitizes user HTML with DOMPurify                                                              |

## Vulnerability and Risk

**Vulnerability:** DOMPurify is safe with its defaults. Each option below widens what it lets through, so the call still looks like sanitization while attacker markup runs.

**Risk:** Stored or reflected XSS through a value the team believes is sanitized.

## Rule Details

The call is `sanitize(html, config)` or `setConfig(config)` on a value that comes from `dompurify` or `isomorphic-dompurify`: an import, a `require`, an instance made by calling the package with a window (`createDOMPurify(window).sanitize(...)`), or a variable or destructured name assigned once from any of those. The config is an object literal, or a `const` initialised with one. No type information is needed. Reported:

- `ALLOW_UNKNOWN_PROTOCOLS: true`
- `SANITIZE_DOM: false`
- `SAFE_FOR_XML: false`
- `ADD_TAGS` / `ALLOWED_TAGS` listing `script`, `iframe`, `object`, `embed`, `base`, `meta` or `link`
- `ADD_ATTR` / `ALLOWED_ATTR` listing an `on*` event handler or `srcdoc`
- `ADD_URI_SAFE_ATTR` listing `href`, `src`, `action`, `formaction`, `xlink:href` or `data`: DOMPurify skips its URL check for these, so `javascript:` gets through
- `ALLOWED_URI_REGEXP` set to a regular expression literal that matches `javascript:alert(1)`, or that is not anchored with `^` (DOMPurify searches the whole value, so `/https:/` accepts `javascript:alert(1)//https:`)

A method with the same name on anything that does not come from the package is never read.

## Examples

### ❌ Incorrect

```ts
import DOMPurify from 'dompurify';
DOMPurify.sanitize(html, { ADD_TAGS: ['iframe'], ADD_ATTR: ['onload'] });
```

```ts
DOMPurify.sanitize(html, { ALLOWED_URI_REGEXP: /https?:/ });
```

```ts
DOMPurify.sanitize(html, { ADD_URI_SAFE_ATTR: ['href'] });
```

### ✅ Correct

```ts
import DOMPurify from 'dompurify';
DOMPurify.sanitize(html);
DOMPurify.sanitize(html, {
  ALLOWED_TAGS: ['b', 'i', 'a'],
  ALLOWED_ATTR: ['href'],
});
```

## Options

| Option   | Type      | Default | Description                                     |
| -------- | --------- | ------- | ----------------------------------------------- |
| `strict` | `boolean` | `false` | Also report settings that are not unsafe alone. |

```js
'browser-security/no-unsafe-dompurify-config': ['error', { strict: true }]
```

`strict` adds:

- `ADD_TAGS` / `ALLOWED_TAGS` listing `form`, `input`, `textarea`, `select`, `style`, `svg` or `math`. DOMPurify allows these by default, so listing them widens nothing; turn this on if your policy is to keep them out of user HTML.
- `WHOLE_DOCUMENT: true`, which returns `<html>`, `<head>` and `<body>` as well as the fragment.
- `RETURN_TRUSTED_TYPE: false`, which is DOMPurify's default; turn this on if you enforce Trusted Types.

## When Not To Use It

When the sanitized output goes into a sandboxed iframe that has no script permission.

## Related Rules

- [`no-innerhtml`](./no-innerhtml.md): HTML written to the page without sanitizing
- [`no-angular-bypass-sanitization`](./no-angular-bypass-sanitization.md)

## Known False Negatives

- **Config built at runtime:** a config from a function call, a `let`, or a spread is not read.
- **Hooks:** `DOMPurify.addHook` callbacks that put unsafe content back are not analysed.
- **Regular expressions held in a variable:** only a regular expression literal is tested.
- **Purifiers from another file or an object property:** `this.purify` or a re-export from a local module is not followed.
- **Computed option keys:** `{ [name]: true }` is not read.

## Further Reading

- [DOMPurify configuration](https://github.com/cure53/DOMPurify#can-i-configure-dompurify)
- [CWE-79](https://cwe.mitre.org/data/definitions/79.html)
