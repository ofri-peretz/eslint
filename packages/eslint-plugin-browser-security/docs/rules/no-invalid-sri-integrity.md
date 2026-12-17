---
title: no-invalid-sri-integrity
description: Require a well-formed Subresource Integrity value
tags: ['security', 'browser', 'sri', 'integrity', 'cwe-353']
category: security
severity: medium
cwe: CWE-353
autofix: false
---

> **Keywords:** integrity, SRI, subresource integrity, sha384, script, link, CWE-353
> **CWE:** [CWE-353](https://cwe.mitre.org/data/definitions/353.html)

<!-- @rule-summary -->

Require a well-formed Subresource Integrity value
<!-- @/rule-summary -->

Reports an `integrity` value that is not `sha256-`, `sha384-` or `sha512-` followed by a base64 digest of the right length. This rule is part of [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-353](https://cwe.mitre.org/data/definitions/353.html) (Missing Support for Integrity Check) |
| **CVSS**          | 5.3 Medium                                                                                       |
| **Auto-Fix**      | None                                                                                             |
| **Category**      | Security                                                                                         |

## Vulnerability and Risk

**Vulnerability:** A browser ignores a malformed `integrity` value, so the resource loads with no check.

**Risk:** The page looks protected and is not: a tampered CDN file runs.

## Rule Details

Each space separated token must be a supported algorithm with a 32, 48 or 64 byte base64 digest respectively, with optional `?options`. Checked on `<script>` and `<link>` in JSX, `.integrity =` and `setAttribute('integrity', …)`. Dynamic values are skipped.

## Examples

### ❌ Incorrect

```ts
<script src="/a.js" integrity="md5-abc" />;
```

### ✅ Correct

```ts
<script src="/a.js" integrity="sha384-<48-byte digest, base64>" />;
```

## Options

This rule has no options.

## When Not To Use It

Never; a wrong value is always a bug.

## Related Rules

- [`no-eval`](./no-eval.md)

## Known False Negatives

- **Wrong but well-formed digest:** only the format is checked, not the file.

## Further Reading

- [MDN: Subresource Integrity](https://developer.mozilla.org/docs/Web/Security/Subresource_Integrity)
- [CWE-353](https://cwe.mitre.org/data/definitions/353.html)
