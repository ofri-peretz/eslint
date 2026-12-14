---
title: no-hardcoded-tmp-path
description: Disallow creating a file at a fixed path in /tmp, /var/tmp or /dev/shm
tags: ['security', 'filesystem', 'temp-files', 'cwe-377', 'cwe-379', 'nodejs']
category: security
severity: medium
cwe: CWE-377
owasp: 'A01:2021'
autofix: false
---

> **Keywords:** tmp, /tmp, /var/tmp, /dev/shm, mkdtemp, tmpdir, temporary file, CWE-377, CWE-379, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-377](https://cwe.mitre.org/data/definitions/377.html)  
> **OWASP:** [A01:2021-Broken Access Control](https://owasp.org/Top10/A01_2021-Broken_Access_Control/)

<!-- @rule-summary -->

Disallow creating a file at a fixed path in /tmp, /var/tmp or /dev/shm
<!-- @/rule-summary -->

Detects an `fs` call that creates, opens or writes a path that is fixed text under `/tmp`, `/var/tmp` or `/dev/shm`. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Not in `recommended`; on in `strict`**

## Quick Summary

| Aspect            | Details                                                                              |
| ----------------- | ------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-377](https://cwe.mitre.org/data/definitions/377.html) (Insecure Temporary File) |
| **CVSS**          | 7.1 High                                                                             |
| **Severity**      | Medium (a predictable shared path can be pre-created or swapped)                     |
| **Auto-Fix**      | None                                                                                 |
| **Category**      | Security                                                                             |
| **Best For**      | Node.js code that uses the core APIs described below                                 |

## Vulnerability and Risk

**Vulnerability:** These directories are writable by every local user. A fixed name in them is known in advance, so another account can create the file or a symbolic link first, or read what is written (CWE-377, with CWE-379 for a file created in a directory with wrong permissions).

**Risk:** The application writes through the attacker-made link, overwrites a file it did not intend to, or hands data to a file the attacker already holds open.

## Rule Details

The rule reports the first argument of `writeFile`, `appendFile`, `createWriteStream`, `open` and `mkdir` (and Sync and promise forms) when it is fully constant text (a string, a template literal without interpolation, or a single-assignment `const` of either) equal to `/tmp`, `/var/tmp` or `/dev/shm` or starting with one of them followed by `/`. `/tmpfs` and `/var/tmpdir` are different names and are not reported. `mkdtemp` is the fix and is never reported. The binding is proven from `fs` or `node:fs`, `fs/promises`, never from the spelling.

Distinct from [`no-data-in-temp-storage`](./no-data-in-temp-storage.md): that rule is about sensitive data written to temp storage (CWE-312); this one is about the predictable shared location, whatever the data is.

## Examples

### ❌ Incorrect

```typescript
import fs from 'node:fs';

fs.writeFileSync('/tmp/report.csv', data);
fs.mkdirSync('/var/tmp/app');
```

### ✅ Correct

```typescript
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-'));
fs.writeFileSync(path.join(dir, 'report.csv'), data, { mode: 0o600 });
```

## Options

This rule has no options.

## When Not To Use It

- Scripts that run on a single-user machine or in a container with a private `/tmp`.
- A well-known socket or lock path owned by a service the code is meant to join.

## Related Rules

- [`no-data-in-temp-storage`](./no-data-in-temp-storage.md): Sensitive data written to temp storage
- [`no-permissive-file-mode`](./no-permissive-file-mode.md): World-writable modes

## Known False Negatives

### Paths built at run time

```typescript
// NOT DETECTED: the directory is a variable
fs.writeFileSync(`${TMP}/report.csv`, data);
fs.writeFileSync(path.join('/tmp', 'report.csv'), data);
```

**Mitigation:** Create a private directory with `fs.mkdtemp` and write inside it.

## Further Reading

- **[CWE-377: Insecure Temporary File](https://cwe.mitre.org/data/definitions/377.html)**: Official CWE entry
- **[CWE-379](https://cwe.mitre.org/data/definitions/379.html)**: Temporary file in a directory with incorrect permissions
- **[Node.js fs.mkdtemp](https://nodejs.org/api/fs.html#fsmkdtempprefix-options-callback)**: The safe way
