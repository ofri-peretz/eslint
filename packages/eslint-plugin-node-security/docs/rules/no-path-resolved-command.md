---
title: no-path-resolved-command
description: Disallow spawning a child process by a bare program name that PATH decides
tags: ['security', 'child-process', 'path-search', 'cwe-426', 'nodejs']
category: security
severity: high
cwe: CWE-426
owasp: 'A08:2021'
autofix: false
---

> **Keywords:** child_process, spawn, execFile, exec, PATH, untrusted search path, CWE-426, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-426](https://cwe.mitre.org/data/definitions/426.html)  
> **OWASP:** [A08:2021-Software and Data Integrity Failures](https://owasp.org/Top10/A08_2021-Software_and_Data_Integrity_Failures/)

<!-- @rule-summary -->

Disallow spawning a child process by a bare program name that PATH decides
<!-- @/rule-summary -->

Detects a `child_process` call whose program is a bare name, so the `PATH` search picks the executable. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Not in `recommended`; on in `strict`**

## Quick Summary

| Aspect            | Details                                                                            |
| ----------------- | ---------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-426](https://cwe.mitre.org/data/definitions/426.html) (Untrusted Search Path) |
| **CVSS**          | 7.8 High                                                                           |
| **Severity**      | High (a writable PATH entry runs attacker code)                                    |
| **Auto-Fix**      | None                                                                               |
| **Category**      | Security                                                                           |
| **Best For**      | Node.js code that uses the core APIs described below                               |

## Vulnerability and Risk

**Vulnerability:** `spawn('git')` does not name a file: the operating system walks `PATH` and runs the first `git` it finds. Whoever controls an earlier `PATH` directory, or the working directory on some platforms, chooses the program.

**Risk:** In a service, a CI job or a CLI run with a customised `PATH`, a planted `git`, `openssl` or `tar` runs with the privileges of the Node process.

## Rule Details

The rule reports the first argument of these `child_process` calls when it is a literal (or a single-assignment `const`) naming a program without a path separator:

| Call                                             | What counts as a bare program                                                                                                                                          |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spawn`, `spawnSync`, `execFile`, `execFileSync` | the whole string has no `/` or `\`                                                                                                                                     |
| `exec`, `execSync`                               | the first word of the shell line is a plain name (letters, digits, `.`, `_`, `+`, `-`); a template literal is judged by the static text before its first interpolation |

`fork` is not reported: its first argument is a module path, not a program. A quoted, expanded or assigned first word (`"git"`, `$GIT`, `FOO=1 git`) is not reported. The binding is proven from `child_process` or `node:child_process`, never from the spelling.

This rule is about which executable runs (CWE-426). [`detect-child-process`](./detect-child-process.md) and [`no-shell-injection`](./no-shell-injection.md) are about what reaches the command line (CWE-78); a call can satisfy one and trip the other.

## Examples

### ❌ Incorrect

```typescript
import { spawn, execSync } from 'node:child_process';

spawn('git', ['status']);
execSync('openssl version');
```

### ✅ Correct

```typescript
import { spawn, execSync } from 'node:child_process';

spawn('/usr/bin/git', ['status']);
execSync('/usr/bin/openssl version');

// resolved once at start-up from a trusted location
spawn(process.execPath, ['worker.js']);
```

## Options

This rule has no options.

## When Not To Use It

- Developer tooling and scripts that run in a trusted shell where `PATH` is the developer's own and the portable name is the point.
- Programs that exist at different absolute paths on each platform and are resolved by a vetted helper.

## Related Rules

- [`detect-child-process`](./detect-child-process.md): Flags a command built from untrusted input (CWE-78)
- [`no-shell-injection`](./no-shell-injection.md): Flags a shell line with interpolated input

## Known False Negatives

### Programs chosen at run time

```typescript
// NOT DETECTED: the program is a variable
spawn(config.editor, args);
```

**Mitigation:** Resolve the program to an absolute path once, from a trusted directory, and pass that.

## Further Reading

- **[CWE-426: Untrusted Search Path](https://cwe.mitre.org/data/definitions/426.html)**: Official CWE entry
- **[Node.js child_process](https://nodejs.org/api/child_process.html)**: spawn and execFile
