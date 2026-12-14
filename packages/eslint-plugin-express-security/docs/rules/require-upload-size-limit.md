---
title: require-upload-size-limit
description: Require a per-file size cap on multer, express-fileupload, formidable and busboy upload parsers
tags: ['security', 'express', 'dos', 'file-upload', 'cwe-770']
category: security
severity: medium
cwe: CWE-770
owasp: 'A05:2021'
autofix: false
---

> **Keywords:** multer, express-fileupload, formidable, busboy, fileSize, maxFileSize, file upload, DoS, CWE-770, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-770](https://cwe.mitre.org/data/definitions/770.html)  
> **OWASP:** [A05:2021-Security Misconfiguration](https://owasp.org/Top10/A05_2021-Security_Misconfiguration/)

<!-- @rule-summary -->

Require a per-file size cap on multer, express-fileupload, formidable and busboy upload parsers
<!-- @/rule-summary -->

Detects an upload parser created with no cap on the size of one uploaded file. This rule is part of [`eslint-plugin-express-security`](https://www.npmjs.com/package/eslint-plugin-express-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `warn`**

## Quick Summary

| Aspect            | Details                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-770](https://cwe.mitre.org/data/definitions/770.html) (Allocation of Resources Without Limits) |
| **CVSS**          | 5.3 Medium                                                                                          |
| **Severity**      | Medium (disk or memory exhaustion by one client)                                                    |
| **Auto-Fix**      | None                                                                                                |
| **Category**      | Security                                                                                            |
| **Best For**      | Express apps that accept file uploads                                                               |

## Vulnerability and Risk

**Vulnerability:** `multer`, `express-fileupload`, `busboy` and `formidable` impose no ceiling on a file unless you set one. The body-parser limit does not apply to multipart bodies.

**Risk:** A single request can stream a file as large as the disk (or, with memory storage, the heap) allows. A few concurrent uploads exhaust the host.

## Rule Details

The parser is proven from the package the file imports, never from the local name. The options argument is read statically.

| Package              | Cap that satisfies the rule |
| -------------------- | --------------------------- |
| `multer`             | `limits.fileSize`           |
| `express-fileupload` | `limits.fileSize`           |
| `busboy`             | `limits.fileSize`           |
| `formidable`         | `maxFileSize`               |

- **Reported:** no options, `{}`, only other keys, `limits` without `fileSize`, or the other package's cap spelling.
- **Abstains** when the options cannot be read: a variable, a spread, or a computed key may carry the cap.
- `formidable` is matched as `formidable()`, `new IncomingForm()` and `new Formidable()`.

## Examples

### ❌ Incorrect

```ts
import multer from 'multer';
const upload = multer({ dest: 'uploads/' });

import { IncomingForm } from 'formidable';
const form = new IncomingForm();
```

### ✅ Correct

```ts
import multer from 'multer';
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 },
});

import formidable from 'formidable';
const form = formidable({ maxFileSize: 5 * 1024 * 1024 });
```

## Options

This rule has no options.

## When Not To Use It

When a gateway in front of the app enforces the upload ceiling and you accept that the code does not say so. Prefer stating the cap in code as well.

## Related Rules

- [`require-express-body-parser-limits`](./require-express-body-parser-limits.md): the same check for JSON, form and text bodies

## Known False Negatives

- **Options in a variable or spread:** `multer(options)` is not read, so a missing cap there is not reported.
- **Other upload libraries** (`busboy` wrappers, `multiparty`, `@fastify/multipart`) are not matched.
- **A cap far larger than the host can hold** is accepted: the rule checks that a number was chosen, not its value.

## Further Reading

- [multer limits](https://github.com/expressjs/multer#limits)
- [formidable maxFileSize](https://github.com/node-formidable/formidable#options)
- [CWE-770](https://cwe.mitre.org/data/definitions/770.html)
