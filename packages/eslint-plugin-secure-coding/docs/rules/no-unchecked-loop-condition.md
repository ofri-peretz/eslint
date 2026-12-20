---
title: no-unchecked-loop-condition
description: Detects unchecked loop conditions that could cause DoS
tags: ['security', 'core']
category: security
severity: medium
cwe: CWE-400
autofix: false
---

> **Keywords:** unchecked loop, CWE-400, CWE-835, infinite loop, DoS, security

<!-- @rule-summary -->

Detects unchecked loop conditions that could cause DoS
<!-- @/rule-summary -->

**CWE:** [CWE-400](https://cwe.mitre.org/data/definitions/400.html)  
**OWASP Mobile:** [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/)

Detects unchecked loop conditions that could cause DoS. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding).

💼 This rule is set to **error** in the `recommended` config.

## Quick Summary

| Aspect            | Details                                                              |
| ----------------- | -------------------------------------------------------------------- |
| **CWE Reference** | CWE-400 (Uncontrolled Resource Consumption), CWE-835 (Infinite Loop) |
| **Severity**      | High (CVSS 7.5)                                                      |
| **Auto-Fix**      | 💡 Suggestions available                                             |
| **Category**      | Security                                                             |

## Vulnerability and Risk

**Vulnerability:** Unchecked loop conditions allow loops to execute potentially indefinitely or for an excessive number of iterations, often driven by user input.

**Risk:** An attacker can provide input that causes the loop to run for a very long time or infinite times, consuming all available CPU or memory resources (Denial of Service - DoS), making the application unresponsive for legitimate users.

## Rule Details

Loops with unchecked conditions can cause denial of service by consuming excessive CPU time or memory. This includes:

- Infinite loops without termination
- Loops with user-controlled bounds
- Recursion without depth limits
- Missing timeout protections

### Why This Matters

| Issue                    | Impact                  | Solution                   |
| ------------------------ | ----------------------- | -------------------------- |
| 🔄 **Infinite Loop**     | Service unavailable     | Add termination conditions |
| ⏱️ **CPU Exhaustion**    | Performance degradation | Limit iterations           |
| 💾 **Memory Exhaustion** | Application crash       | Add timeout protection     |

## Examples

### ❌ Incorrect

```typescript
// Infinite loop
while (true) {
  processItem();
}

// User-controlled loop bound
const iterations = parseInt(req.query.count);
for (let i = 0; i < iterations; i++) {
  doWork(); // Could run billions of times!
}

// Destructuring reads the same request field
const { limit } = req.query;
for (let i = 0; i < limit; i++) doWork();

// Unbounded recursion
function recurse(data) {
  return recurse(data.child);
}
```

### ✅ Correct

```typescript
// While loop with break condition
let attempts = 0;
const MAX_ATTEMPTS = 100;
while (true) {
  if (processItem() || attempts++ >= MAX_ATTEMPTS) {
    break;
  }
}

// Limit user-controlled iterations
const MAX_ITERATIONS = 1000;
const iterations = Math.min(parseInt(req.query.count) || 0, MAX_ITERATIONS);
for (let i = 0; i < iterations; i++) {
  doWork();
}

// Cycle detection
const visited = new Set();
let node = head;
while (node && !visited.has(node)) {
  visited.add(node);
  process(node);
  node = node.next;
}

// Bounded recursion
function recurse(data, depth = 0, maxDepth = 100) {
  if (depth >= maxDepth) return null;
  return recurse(data.child, depth + 1, maxDepth);
}
```

## Configuration

```javascript
{
  rules: {
    'secure-coding/no-unchecked-loop-condition': ['error', {
      maxStaticIterations: 10000,
      userInputVariables: ['req', 'request', 'input'],
      allowWhileTrueWithBreak: true,
      maxRecursionDepth: 100
    }]
  }
}
```

## Options

| Option                    | Type       | Default                                                    | Description                                                                                                                                                      |
| ------------------------- | ---------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `maxStaticIterations`     | `number`   | `0`                                                        | Opt-in budget: literal iteration count (number or BigInt) above which a loop is reported. `0` turns it off — a literal bound is not input                        |
| `userInputVariables`      | `string[]` | `["req","request","body","query","params","input","data"]` | Variable names treated as user-controlled input                                                                                                                  |
| `allowWhileTrueWithBreak` | `boolean`  | `true`                                                     | Allow an infinite-loop form (`while (true)`, `while (1)`, `do … while (true)`, `for (;;)`) whose body leaves it: a `break` of that loop, a `return` or a `throw` |
| `maxRecursionDepth`       | `number`   | `10`                                                       | Recursion depth above which a call is reported                                                                                                                   |
| `trustedSanitizers`       | `string[]` | `[]`                                                       | Additional function names to consider as loop protectors                                                                                                         |
| `trustedAnnotations`      | `string[]` | `[]`                                                       | Additional JSDoc annotations to consider as safe markers                                                                                                         |
| `strictMode`              | `boolean`  | `false`                                                    | Disable all false positive detection (strict mode)                                                                                                               |

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
🔒 CWE-400 OWASP:A06 CVSS:7.5 | Uncontrolled Resource Consumption (ReDoS) detected | HIGH
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A06_2021/
```

### Message Components

| Component                 | Purpose                | Example                                                                                                                                                                                                                                                       |
| :------------------------ | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Risk Standards**        | Security benchmarks    | [CWE-400](https://cwe.mitre.org/data/definitions/400.html) [OWASP:A06](https://owasp.org/Top10/A06_2021-Injection/) [CVSS:7.5](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description**     | Specific vulnerability | `Uncontrolled Resource Consumption (ReDoS) detected`                                                                                                                                                                                                          |
| **Severity & Compliance** | Impact assessment      | `HIGH`                                                                                                                                                                                                                                                        |
| **Fix Instruction**       | Actionable remediation | `Follow the remediation steps below`                                                                                                                                                                                                                          |
| **Technical Truth**       | Official reference     | [OWASP Top 10](https://owasp.org/Top10/A06_2021-Injection/)                                                                                                                                                                                                   |

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Loops that advance by self-reference

**Why**: Termination depends on the _data_ being acyclic and finite, which is not a
syntactic property. The identical shape is correct in an AST parent walk, a scope-chain
walk, a prototype-chain walk and a queue drain, and wrong only when the structure loops.

```typescript
// ❌ NOT DETECTED - terminates iff the list is acyclic
let node = head;
while (node) {
  process(node);
  node = node.next;
}
```

**Mitigation**: Carry a `visited` set, or bound the walk with a counter.

### Find-up walks without a root guard

**Why**: Termination depends on a library function reaching a fixpoint — `dirname('/')`
returns `'/'`, so a walk that never compares against its own previous value spins at the
filesystem root. The rule cannot know which callee is idempotent.

```typescript
// ❌ NOT DETECTED - spins forever if no ancestor has the file
let dir = dirname(entry);
while (!existsSync(join(dir, 'package.json'))) dir = dirname(dir);
```

**Mitigation**: Break when the parent stops changing (`if (parent === dir) break;`).

### Why these stay undetected

Detecting them in general is undecidable, and the syntactic approximation measures
**0 true positives out of 1 report** across this repository's 740 rule sources — its only
hit is a correct AST parent walk, including ones inside this rule's own implementation.
The rule reports only what it can prove: `while (true)`/`for (;;)` without an exit, and
loop bounds reached from user input. See
`benchmarks/rule-corpus/secure-coding__no-unchecked-loop-condition/MANIFEST.md`, which
keeps undecidable shapes as measured misses rather than guessed reports.

## When Not To Use It

- A worker, daemon or server loop that is meant to run for the life of the process, such as `while (true) { await queue.next(); }`, and stops only when the process is killed. Disable the one line.
- A loop count taken from a request field that a validation layer (a schema check, for example) has already capped before this code runs. The rule only sees names, so it still reports. Disable that line and say where the cap is.
- Test files and fixtures with loops over fake data.

```js
// eslint-disable-next-line secure-coding/no-unchecked-loop-condition -- worker loop; process manager stops it
while (true) {
  await handleNextJob();
}
```

## Further Reading

- **[CWE-400](https://cwe.mitre.org/data/definitions/400.html)** - Uncontrolled resource consumption
- **[CWE-835](https://cwe.mitre.org/data/definitions/835.html)** - Loop with unreachable exit condition
- **[OWASP DoS](https://owasp.org/www-community/attacks/Denial_of_Service)** - DoS prevention

## Related Rules

- [`no-unlimited-resource-allocation`](./no-unlimited-resource-allocation.md) - Unbounded allocations
- [`no-redos-vulnerable-regex`](./no-redos-vulnerable-regex.md) - ReDoS patterns
