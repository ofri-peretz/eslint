---
title: no-unclosed-spawn-log-fd
description: Disallow leaving open in the parent an fd opened for a child process stdio.
tags: ['reliability', 'resources']
category: quality
autofix: false
---

> **Keywords:** no-unclosed-spawn-log-fd, ESLint rule, oxlint, reliability, file descriptor leak, CWE-775

<!-- @rule-summary -->

`const fd = fs.openSync(log, 'a')` handed to `spawn`, `spawnSync` or `fork` in `stdio` gives the child its own copy of the descriptor. The parent's copy stays open until the parent exits, so a long-running parent that launches children leaks one fd per launch (CWE-775). The rule reports the binding when the parent never closes it.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                    |
| ------------ | ---------------------------------------------------------- |
| **Severity** | Low                                                        |
| **Auto-Fix** | No                                                         |
| **Category** | Reliability                                                |
| **CWE**      | [CWE-775](https://cwe.mitre.org/data/definitions/775.html) |

## Examples

### ❌ Incorrect

```js
import { openSync } from 'node:fs';
import { spawn } from 'node:child_process';

const out = openSync(logPath, 'a');
spawn(process.execPath, args, {
  detached: true,
  stdio: ['ignore', out, out],
}).unref();
```

### ✅ Correct

```js
import { openSync, closeSync } from 'node:fs';
import { spawn } from 'node:child_process';

const out = openSync(logPath, 'a');
try {
  spawn(process.execPath, args, {
    detached: true,
    stdio: ['ignore', out, out],
  }).unref();
} finally {
  closeSync(out);
}
```

## What is not reported

- An fd that is closed anywhere in its scope (`closeSync(fd)`, `fs.close(fd)`), in a `finally` or not.
- An fd that leaves the scope: returned, exported, stored on a property, or passed to any other function, which may close it.
- `openSync` or `spawn` that do not resolve to `fs` / `child_process` (`node:` prefix included).
- `exec`, `execSync`, `execFile` and `execFileSync`: they do not detach, so the leak ends with the call.

## Options

This rule has no options.

## Known False Negatives

- An options object built elsewhere (`const opts = { stdio: [...] }; spawn(cmd, args, opts)`) is not followed.
- An fd reassigned with `let` is skipped.

## When Not To Use It

Turn it off for short scripts that exit right after spawning; the leak ends with the process.
