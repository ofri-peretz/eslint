---
title: no-missing-null-checks
description: "ESLint Rule: no-missing-null-checks with LLM-optimized suggestions and auto-fix capabilities."
tags: ['quality', 'reliability']
category: quality
autofix: suggestions
---

> **Keywords:** no missing null checks, quality, ESLint rule, JavaScript, TypeScript, [CWE-476](https://cwe.mitre.org/data/definitions/476.html), SonarQube RSPEC-2259


<!-- @rule-summary -->
ESLint Rule: no-missing-null-checks with LLM-optimized suggestions and auto-fix capabilities.
<!-- @/rule-summary -->

ESLint Rule: no-missing-null-checks with LLM-optimized suggestions and auto-fix capabilities.

## Quick Summary

| Aspect         | Details                                      |
| -------------- | -------------------------------------------- |
| **Severity**   | Error (code quality)                        |
| **Auto-Fix**   | ❌ No                                        |
| **Category**   | Quality |
| **ESLint MCP** | ✅ Optimized for ESLint MCP integration      |
| **Best For**   | Production applications                      |
| **Suggestions** | ✅ 4 available           |

## Rule Details

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'primaryColor': '#f8fafc',
    'primaryTextColor': '#1e293b',
    'primaryBorderColor': '#334155',
    'lineColor': '#475569',
    'c0': '#f8fafc',
    'c1': '#f1f5f9',
    'c2': '#e2e8f0',
    'c3': '#cbd5e1'
  }
}}%%
flowchart TD
    A[🔍 Detect no missing null checks] --> B{Valid pattern?}
    B -->|❌ No| C[🚨 Report violation]
    B -->|✅ Yes| D[✅ Pass]

    classDef startNode fill:#f0fdf4,stroke:#16a34a,stroke-width:2px,color:#1f2937
    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#1f2937

    class A startNode
    class C errorNode
```

### Why This Matters

| Issue                | Impact                                | Solution                    |
| -------------------- | ------------------------------------- | --------------------------- |
| 🔒 **Security/Code Quality** | [Specific issue] | [Solution approach] |
| 🐛 **Maintainability** | [Impact] | [Fix] |
| ⚡ **Performance**   | [Impact] | [Optimization] |

### What counts as a null check

The rule reports a dereference — `v.p`, `v['p']`, `v.m()`, or destructuring
`const { p } = v` / `const [a] = v`, which throws the same TypeError — only when
this file carries **evidence** the value may be null — `let x;` never written, `= null` / `= undefined`, or a platform
call documented to return null on a miss (`find`, `match`, `exec`,
`getElementById`, `querySelector`, …). Any of these guards clears it:

| Guard | Example |
| ----- | ------- |
| Optional chaining | `hit?.name` |
| Truthy or `!= null` test enclosing the read | `if (hit) { hit.name }`, `hit && hit.name`, `hit ? hit.name : ''` |
| Falsy guard that **leaves** before the read | `if (!hit) return; hit.name` — also `if (hit == null) throw …; hit.name`, `if (!hit \|\| stale) continue; hit.name` |
| Loop test guarding its body | `while (m) { m[1] }`, `for (; m; ) { m[1] }` (not `do … while`, not a read after the loop) |
| Falsy test on the left of `\|\|` | `!hit \|\| hit.stale`, `hit == null \|\| hit.stale` |
| Any conjunct of a left-nested `&&` | `m && s.length && m[1]`, `Boolean(m) && m[1]`, `m != null && m[1]`, or both `m !== null && m !== undefined` (one strict check alone leaves the other nullish value open) |
| Call that cannot return, declared in this file | `if (!hit) fail('x'); hit.name` where `fail(): never` is declared in the same file, or `process.exit()` |
| Length test over `pop()` / `shift()` | `while (q.length) { const n = q.pop(); n.go() }` (one shrinking call per iteration) |
| TypeScript narrowing (type-aware mode) | `if (!page) notFound(); page.data` when `notFound(): never` |

A binding written by a closure (`let info = null; … enter() { info = node }`) counts as filled when the read sits in another function, because the writer runs before the reader is called. A destructured element (`const [, a] = s.match(re)`) is judged on its own, not on the container.

The exiting guard must name the **same binding** as the read: an outer
`if (!hit) return` says nothing about an inner `let hit` that shadows it.

**Type-aware mode.** When `@typescript-eslint/parser` runs with `projectService`
(or `project`), the rule asks the checker for the type of the object being
dereferenced. A non-nullable type is a veto — TypeScript's control-flow
narrowing knows about `never`-returning calls, `asserts` functions and declared
return types that syntax cannot see. The veto only subtracts: a nullable type
falls through to the evidence gate above, and `any` / `unknown` carry no
information, so types never add a finding. Without type information the rule
behaves identically to the syntax-only description.

### Proven null at the read

A test that decides whether the code runs at all can PROVE the value is null or undefined where it is read. That is a certain TypeError, so the rule reports it **without** needing evidence from the file:

```ts
x == null && x.prop;               // right of && after a nullish test
null != x || x.prop;               // right of || after a non-null test
if (x === undefined) { x.call(); } // consequent of a nullish test
if (typeof x === 'undefined') { x.call(); }
if (x != null) {} else { x.foo; }  // alternate of a non-null test
```

`==`, `===`, `!=`, `!==` against `null` / `undefined` (either side) and `typeof x === 'undefined'` count as the test. A write to the value inside the guarded code cancels the proof, and a nested function is its own scope. `for (const i of v)` is read like destructuring: it throws on a null or undefined `v`, so it is reported when the file carries evidence for `v`.

## Configuration

| Option          | Type      | Default | Description                         |
| --------------- | --------- | ------- | ----------------------------------- |
| `ignoreInTests` | `boolean` | `true`  | Skip `*.test.*` / `*.spec.*` files  |

`requireExplicitChecks` is accepted by the schema for compatibility and has no
effect.

## Examples

### ❌ Incorrect

```typescript
const hit = users.find((u) => u.id === id);
hit.name; // undefined on a miss

const { name } = users.find((u) => u.id === id); // destructuring reads through it too

let selected: User | null = null;
selected.name; // nothing has been written yet
```

### ✅ Correct

```typescript
const hit = users.find((u) => u.id === id);
hit?.name;
if (hit) use(hit.name);
if (!hit) return;
const { name } = hit;

const user = load(id); // no evidence the call can return null
user.name;
```

## Configuration Examples

### Basic Usage

```javascript
// eslint.config.mjs
export default [
  {
    rules: {
      'reliability/no-missing-null-checks': 'error',
    },
  },
];
```

## LLM-Optimized Output

```
🚨 no missing null checks | Description | MEDIUM
   Fix: Suggestion | Reference
```

## Related Rules

- [`rule-name`](./rule-name.md) - Description

## Further Reading

- **[Reference](https://example.com)** - Description
## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Dynamic Variable References

**Why**: Static analysis cannot trace values stored in variables or passed through function parameters.

```typescript
// ❌ NOT DETECTED - Value from variable
const value = externalSource();
processValue(value); // Variable origin not tracked
```

**Mitigation**: Implement runtime validation and review code manually. Consider using TypeScript branded types for validated inputs.

### Wrapped or Aliased Functions

**Why**: Custom wrapper functions or aliased methods are not recognized by the rule.

```typescript
// ❌ NOT DETECTED - Custom wrapper
function myWrapper(data) {
  return internalApi(data); // Wrapper not analyzed
}
myWrapper(unsafeInput);
```

**Mitigation**: Apply this rule's principles to wrapper function implementations. Avoid aliasing security-sensitive functions.

### Imported Values

**Why**: When values come from imports, the rule cannot analyze their origin or construction.

```typescript
// ❌ NOT DETECTED - Value from import
import { getValue } from './helpers';
processValue(getValue()); // Cross-file not tracked
```

**Mitigation**: Ensure imported values follow the same constraints. Use TypeScript for type safety.