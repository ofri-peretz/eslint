---
title: no-permissive-file-mode
description: Disallow a literal fs mode that lets the group or other users write
tags: ['security', 'filesystem', 'permissions', 'cwe-732', 'nodejs']
category: security
severity: high
cwe: CWE-732
owasp: 'A01:2021'
autofix: false
---

> **Keywords:** file mode, chmod, mkdir, umask, 0o777, 0o666, group-writable, world-writable, CWE-732, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-732](https://cwe.mitre.org/data/definitions/732.html)  
> **OWASP:** [A01:2021-Broken Access Control](https://owasp.org/Top10/A01_2021-Broken_Access_Control/)

<!-- @rule-summary -->

Disallow a literal fs mode that lets the group or other users write
<!-- @/rule-summary -->

Detects an `fs` call that sets a literal mode with the group-write or other-write bit. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Not in `recommended`; on in `strict`**

## Quick Summary

| Aspect            | Details                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-732](https://cwe.mitre.org/data/definitions/732.html) (Incorrect Permission Assignment for Critical Resource) |
| **CVSS**          | 7.8 High                                                                                                           |
| **Severity**      | High (any local user can overwrite the file or directory)                                                          |
| **Auto-Fix**      | None                                                                                                               |
| **Category**      | Security                                                                                                           |
| **Best For**      | Node.js code that uses the core APIs described below                                                               |

## Vulnerability and Risk

**Vulnerability:** A file or directory created or changed with a mode that has the group-write (`0o020`) or other-write (`0o002`) bit lets other accounts on the host replace its contents, plant files next to it or swap it for a link.

**Risk:** A `0o777` upload directory or a `0o666` config file is a write primitive for every local user and every sandboxed process that shares the host. If the file is later read, executed or loaded by a privileged process, that write becomes privilege escalation.

## Rule Details

**Bit test (CWE-732):** the rule reports a literal mode `m` when `m & 0o022 !== 0`: group-write or other-write. Read and execute bits are not tested, so `0o644`, `0o755` and `0o750` are accepted: they are the default umask results and a read bit is not a write primitive. `0o777`, `0o666`, `0o664` and `0o775` are reported.

The mode is read from these `fs` calls (also `fs/promises`, `fs.promises`, and the Sync forms):

| Call                        | Mode position                            |
| --------------------------- | ---------------------------------------- |
| `chmod`, `fchmod`, `lchmod` | second argument                          |
| `mkdir`                     | second argument, bare mode or `{ mode }` |
| `open`                      | third argument                           |
| `writeFile`, `appendFile`   | `{ mode }` in the third argument         |
| `createWriteStream`         | `{ mode }` in the second argument        |

A mode is an integer literal or an octal string such as `'777'`; a `const` that holds one is followed. A computed mode, an options object with a spread, and a negative or fractional number are not reported. The binding is proven from `fs` or `node:fs` (named, renamed, namespace, `require`, bracket access), never from the spelling `fs`.

## Examples

### ❌ Incorrect

```typescript
import fs from 'node:fs';

fs.chmodSync('/srv/app/upload', 0o777);
fs.mkdirSync('/srv/app/cache', { mode: 0o775 });
fs.writeFileSync('/srv/app/config.json', json, { mode: 0o666 });
```

### ✅ Correct

```typescript
import fs from 'node:fs';

fs.chmodSync('/srv/app/upload', 0o700);
fs.mkdirSync('/srv/app/cache', { mode: 0o750 });
fs.writeFileSync('/srv/app/config.json', json, { mode: 0o600 });

// world-readable is the umask default and is not reported
fs.chmodSync('/srv/app/public/index.html', 0o644);
```

## Options

This rule has no options.

## When Not To Use It

- A build tool that must create a shared directory for a group and sets the sticky bit on purpose: scope the rule off for that file.
- Code that only runs on Windows, where POSIX mode bits are mostly ignored.

## Related Rules

- [`no-hardcoded-tmp-path`](./no-hardcoded-tmp-path.md): A fixed path in a shared directory, the other half of a world-writable location
- [`no-data-in-temp-storage`](./no-data-in-temp-storage.md): Sensitive data written to temp storage

## Known False Negatives

### Modes the rule cannot read

```typescript
// NOT DETECTED: the mode is computed
fs.chmodSync(file, parseInt(process.env.MODE, 8));
```

A mode from a variable that is not a single-assignment `const`, from a function call, or from an options object that contains a spread is not evaluated. A `umask` that clears the bits later is not modelled.

**Mitigation:** Keep modes as literals at the call site, and set `process.umask(0o077)` at start-up.

## Further Reading

- **[CWE-732: Incorrect Permission Assignment](https://cwe.mitre.org/data/definitions/732.html)**: Official CWE entry
- **[Node.js fs.chmod](https://nodejs.org/api/fs.html#fschmodpath-mode-callback)**: Mode semantics
