---
title: require-subresource-integrity
description: Require an integrity attribute on a script or stylesheet loaded from another origin
tags: ['security', 'browser', 'sri', 'integrity', 'cdn', 'cwe-353']
category: security
severity: medium
cwe: CWE-353
autofix: false
---

> **Keywords:** integrity, SRI, subresource integrity, CDN, script, stylesheet, supply chain, CWE-353
> **CWE:** [CWE-353](https://cwe.mitre.org/data/definitions/353.html)

<!-- @rule-summary -->

Require an integrity attribute on a script or stylesheet loaded from another origin
<!-- @/rule-summary -->

Reports a `<script src>` or stylesheet `<link href>` that points at another origin and has no `integrity` attribute. This rule is part of [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-353](https://cwe.mitre.org/data/definitions/353.html) (Missing Support for Integrity Check) |
| **CVSS**          | 5.3 Medium                                                                                       |
| **Auto-Fix**      | None                                                                                             |
| **Category**      | Security                                                                                         |
| **Best For**      | Pages that load third-party scripts or styles from a CDN                                         |

## Vulnerability and Risk

**Vulnerability:** A script loaded from another origin runs with the full privileges of your page. Without `integrity` the browser runs whatever that host serves today.

**Risk:** One compromised CDN or one hijacked package version changes your page for every visitor, with no change in your repository.

## Rule Details

A URL is cross-origin when it starts with `https://` or `//` and the host is not `localhost`, `127.0.0.1` or `[::1]`. Reported:

- JSX `<script src>` and `<link rel="stylesheet" href>` with a static cross-origin URL and no `integrity`.
- `const el = document.createElement('script' | 'link')` where `el.src`, `el.href` or `setAttribute('src' | 'href', …)` gets a static cross-origin URL, `el` is a script or stylesheet, and `integrity` is never set.

Not reported: an `http://` URL (the cleartext-transport rules report it, and this rule applies once it is `https`), a spread attribute (it may carry `integrity`), a dynamic URL, a `<link>` that is not a stylesheet, and an element passed to a function other than a DOM insertion call, which may set `integrity` itself.

`no-invalid-sri-integrity` judges an `integrity` value that is there; this rule judges one that is missing.

## Examples

### ❌ Incorrect

```tsx
<script src="https://cdn.example.com/lib.js" />
```

```ts
const s = document.createElement('script');
s.src = 'https://cdn.example.com/lib.js';
document.head.appendChild(s);
```

### ✅ Correct

```tsx
<script
  src="https://cdn.example.com/lib.js"
  integrity="sha384-<digest>"
  crossOrigin="anonymous"
/>
```

```tsx
<script src="/static/lib.js" />
```

## Options

This rule has no options.

## When Not To Use It

When every third-party file is already served through a build step that pins and hashes it.

## Related Rules

- [`no-invalid-sri-integrity`](./no-invalid-sri-integrity.md): a malformed `integrity` value
- [`no-eval`](./no-eval.md)

## Known False Negatives

- **Cleartext URLs:** an `http://` script is not reported here; enable `require-https-only` or `no-http-urls` with this rule.
- **Dynamic URLs:** `src={url}` is skipped because the origin is not known.
- **Markup in strings:** `innerHTML = '<script src="https://…">'` and server-rendered templates are not parsed.
- **Elements that escape:** an element handed to any call other than a DOM insertion method is assumed to be configured there.

## Further Reading

- [MDN: Subresource Integrity](https://developer.mozilla.org/docs/Web/Security/Subresource_Integrity)
- [CWE-353](https://cwe.mitre.org/data/definitions/353.html)
