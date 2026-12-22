---
title: require-stream-error-handler
description: Require an error listener on streams passed to pipe, which does not forward errors
tags: ['security', 'streams', 'cwe-248', 'nodejs', 'denial-of-service']
category: security
severity: high
cwe: CWE-248
owasp: 'A04:2021'
autofix: false
---

> **Keywords:** stream, pipe, error listener, uncaught exception, EventEmitter, pipeline, CWE-248, security, ESLint rule, LLM-optimized
> **CWE:** [CWE-248](https://cwe.mitre.org/data/definitions/248.html)  
> **OWASP:** [A04:2021-Insecure Design](https://owasp.org/Top10/A04_2021-Insecure_Design/)

<!-- @rule-summary -->

Require an error listener on streams passed to pipe, which does not forward errors
<!-- @/rule-summary -->

Detects `.pipe()` on a stream that has no `'error'` listener. This rule is part of [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security) and provides LLM-optimized error messages with fix suggestions.

**🚨 Security rule** | **💡 Provides suggestions** | **⚠️ Set to error in `recommended`**

## Quick Summary

| Aspect            | Details                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-248](https://cwe.mitre.org/data/definitions/248.html) (Uncaught Exception) |
| **Severity**      | High (remote denial of service)                                                 |
| **Auto-Fix**      | 💡 Suggests a listener or `pipeline()`                                          |
| **Category**      | Security                                                                        |
| **ESLint MCP**    | ✅ Optimized for ESLint MCP integration                                         |
| **Best For**      | HTTP servers that stream files, uploads, or compressed bodies                   |

## Vulnerability and Risk

**Vulnerability:** `.pipe()` forwards data and nothing else. It does not forward errors, and it does not destroy the source when the destination fails. A stream that emits `'error'` with no listener re-throws inside the EventEmitter, and in Node an unhandled `'error'` event is an uncaught exception — the process exits.

**Risk:** One request for a missing, unreadable, or permission-denied file is enough to stop the server. That makes it a remote denial of service costing the attacker a single request, with no authentication and no payload.

## Rule Details

The rule reports a `.pipe()` whose source or destination is a stream it can **prove** has no handler:

1. **Constructed inline** — `fs.createReadStream(p).pipe(res)`. The value has no name, so no `'error'` listener can ever have been attached to it. This is a property of the expression, not a heuristic.
2. **Named but never handled** — a name bound to a stream constructor that never appears with `.on('error')`, `.once('error')`, or `.addListener('error')` anywhere in the file.

A stream constructor is a factory call (`createReadStream`, `createWriteStream`, the `zlib` `create*` family), `new` on a `node:stream` class — `PassThrough`, `Transform`, `Readable`, `Writable`, `Duplex` — or `Readable.fromWeb()`, `Writable.fromWeb()` and `Duplex.fromWeb()`, resolved to the module, so a local class that shares the name is not one. For `Readable.fromWeb(body).pipe(dest)` the report lands on the source, which is the stream that emits.

A `ClientRequest` or `ChildProcess` that is not piped is the business of [`require-emitter-error-handler`](./require-emitter-error-handler.md).

A named stream handed to any call other than `.pipe()` — `attachStandardHandlers(s)`, `pipeline(s, res)` — is not reported: the callee may attach the listener, and unproven is not unhandled.

The whole file is judged at `Program:exit`, so a listener registered _after_ the `.pipe()` still counts. Statement order is not the criterion.

`pipeline()` is never reported. It destroys every stream and surfaces the failure through its callback or rejected promise, which is exactly the fix this rule recommends — reporting it would be reporting the mitigation.

## Examples

### ❌ Incorrect

```typescript
import fs from 'fs';

// Constructed inline — nothing can have listened to it
function download(req, res) {
  fs.createReadStream(`./uploads/${req.params.id}`).pipe(res);
}

// The DESTINATION is constructed inline; a disk error is equally fatal
busboy.on('file', (name, file) => {
  file.pipe(fs.createWriteStream(`./tmp/${name}`));
});

// Named, resolvable, never handled
const stream = fs.createReadStream('/etc/hosts');
stream.pipe(res);
```

### ✅ Correct

```typescript
import fs from 'fs';
import { pipeline } from 'stream/promises';

// Name it, handle 'error', then pipe
function download(req, res) {
  const stream = fs.createReadStream(`./uploads/${req.params.id}`);
  stream.on('error', () => {
    if (!res.headersSent) res.status(404).end();
  });
  stream.pipe(res);
}

// Or use pipeline(), which destroys every stream and reports the failure
async function downloadSafely(req, res) {
  try {
    await pipeline(fs.createReadStream(`./uploads/${req.params.id}`), res);
  } catch {
    if (!res.headersSent) res.status(404).end();
  }
}
```

## Configuration

| Option         | Type      | Default | Description                                 |
| -------------- | --------- | ------- | ------------------------------------------- |
| `allowInTests` | `boolean` | `true`  | Allow unhandled stream errors in test files |

```javascript
{
  rules: {
    'node-security/require-stream-error-handler': ['error', {
      allowInTests: true
    }]
  }
}
```

## Security Impact

| Vulnerability           | CWE | OWASP    | CVSS     | Impact                                  |
| ----------------------- | --- | -------- | -------- | --------------------------------------- |
| Uncaught Exception      | 248 | A04:2021 | 7.5 High | Process exit — remote denial of service |
| Improper Error Handling | 391 | A04:2021 | 5.3 Med  | Partial writes, truncated responses     |

## Not a finding

An in-memory source that cannot fail: a `new PassThrough()` with no options, ended once in the same
block, and otherwise only piped from.

```ts
const source = new PassThrough();
source.end(buffer);
source.pipe(res);
```

Writing to it, listening on it, passing it to a call, piping into it or ending it conditionally
brings the report back.

`.pipe()` returns its destination. When a function returns that value, the destination is the
caller's to listen to, and the caller attaches the error handler:

```ts
function check(stream: Readable) {
  const checked = new Transform({ transform: verifyChunk });
  return stream.pipe(checked); // the caller handles 'error'
}
```

A source the function creates itself is not handed back, so it still reports.

## Related Rules

- [`require-emitter-error-handler`](./require-emitter-error-handler.md) — The same crash from `http.request` and `child_process.spawn`, including a request used as a pipe destination
- [`no-unbounded-decompression`](./no-unbounded-decompression.md) — Detect decompression with no output limit
- [`detect-non-literal-fs-filename`](./detect-non-literal-fs-filename.md) — Detect attacker-steerable filesystem paths

## Known False Negatives

### Handlers attached in another module

**Why**: A bare identifier with no visible binding may well be handled by the code that created it. "I could not prove this is handled" is not a finding.

```typescript
// ❌ NOT DETECTED — provenance is outside this file
export function forward(incoming, outgoing) {
  incoming.pipe(outgoing);
}
```

**Mitigation**: Attach the listener where the stream is created, or use `pipeline()` at the boundary.

### A helper that does not actually attach a listener

**Why**: A stream handed to a helper is assumed handled, because the helper may
attach the listener in a body this file cannot judge.

```typescript
// ❌ NOT DETECTED — logStream registers nothing for 'error'
const s = fs.createReadStream(p);
logStream(s);
s.pipe(res);
```

**Mitigation**: Prefer `pipeline()`, which needs no listener bookkeeping at all.

## Listeners the rule follows

`.on()` returns its emitter and `.pipe(dest)` returns `dest`, so in
`src.pipe(dest).on('finish', f).on('error', h)` the `'error'` listener is on `dest`
and covers it, including a destination built in place
(`src.pipe(fs.createWriteStream(p)).on('error', h)`). A stream binding that is **returned** from the
function that built it (`return entry`, resolved by scope, not by name) is handed to the caller, who
owns its listeners, exactly like a stream passed to another call. The return must be in the function
that owns the binding (a `return entry` in a nested function nobody calls hands nothing over), and the
binding must be assigned once (a reassigned one may not be the stream that was piped into). A stream that is piped into and never returned,
passed on or listened to still reports.

## Further Reading

- **[readable.pipe()](https://nodejs.org/api/stream.html#readablepipedestination-options)** — why `pipe` does not forward errors
- **[stream.pipeline()](https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-callback)** — the error-propagating replacement
- **[CWE-248: Uncaught Exception](https://cwe.mitre.org/data/definitions/248.html)** — Official CWE entry

## ⚙️ Options

| Option         | Type      | Default | Description                                 |
| -------------- | --------- | ------- | ------------------------------------------- |
| `allowInTests` | `boolean` | `true`  | Allow unhandled stream errors in test files |
