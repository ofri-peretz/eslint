---
title: no-unhandled-promise
description: Disallow unhandled Promise rejections with LLM-optimized suggestions for proper async error handling.
tags: ['quality', 'reliability', 'async']
category: quality
autofix: suggestions
---

> **Keywords:** unhandled promise, promise rejection, async error handling, Promise, async/await, error handling, Node.js, JavaScript promises, async patterns, promise chains, try/catch, await, error propagation, [CWE-1024](https://cwe.mitre.org/data/definitions/1024.html), SonarQube RSPEC-4635

<!-- @rule-summary -->

Disallow unhandled Promise rejections with LLM-optimized suggestions for proper async error handling. This rule detects promises that are created but never have
<!-- @/rule-summary -->

Disallow unhandled Promise rejections with LLM-optimized suggestions for proper async error handling. This rule detects promises that are created but never have their rejection handled, preventing silent failures in production applications.

## Quick Summary

| Aspect          | Details                                   |
| --------------- | ----------------------------------------- |
| **Severity**    | Error (production safety)                 |
| **Auto-Fix**    | ❌ No (complex logic)                     |
| **Category**    | Error Handling                            |
| **ESLint MCP**  | ✅ Optimized for ESLint MCP integration   |
| **Best For**    | Production applications, async codebases  |
| **Suggestions** | ✅ Add .catch(), use try/catch, use await |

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
    A[🔍 Detect CallExpression] --> B{File shows it returns a Promise?}
    B -->|❌ No| D[✅ Skip]
    B -->|✅ Yes| C{Rejection handled?<br/>.catch / .then with 2 args / await}
    C -->|✅ Yes| D
    C -->|❌ No| E{Value held?<br/>returned / assigned / Promise.all}
    E -->|✅ Yes| D
    E -->|❌ No| G[🚨 Report unhandled promise]

    classDef startNode fill:#f0fdf4,stroke:#16a34a,stroke-width:2px,color:#1f2937
    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#1f2937
    classDef processNode fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#1f2937

    class A startNode
    class G errorNode
    class D processNode
```

### Why This Matters

| Issue                  | Impact                              | Solution                   |
| ---------------------- | ----------------------------------- | -------------------------- |
| 🔒 **Silent Failures** | Errors swallowed without logging    | Proper error handling      |
| 🐛 **Debugging**       | Hard to trace async failures        | Centralized error handling |
| ⚡ **Reliability**     | Application crashes unexpectedly    | Graceful error recovery    |
| 📊 **Monitoring**      | No visibility into promise failures | Error tracking & alerting  |

A call to an `async` function declared in the same file is not reported when that function's whole body is a single `try` with a `catch` that cannot rethrow (no `throw`, `Promise.reject`, `await` or `return <call>` in the `catch` or `finally`), because its promise cannot reject. A `try`/`finally` with no `catch`, a rethrowing `catch`, or any statement before the `try` is still reported.

## Behaviour

- `p["catch"](h)` handles a rejection exactly like `p.catch(h)`.
- A call chain rooted at the global `cy` (Cypress) is not a promise and is never reported.
- An empty function as the `.then` rejection handler (`p.then(ok, function () {})`) swallows the rejection and is reported.
- A non-`async` function counts as promise-producing when a `return` in its own body (not in a nested function) returns `Promise.<static>(...)`, `new Promise(...)` or a `.then` chain, or when an arrow's expression body is one. `function load() { return Promise.reject(); } load();` is reported, in a `try` as well.
- `x().finally(fn)` on any call's result is a promise chain whatever `x` is, so it is reported unless a `.catch` handler follows.

## Configuration

| Option                   | Type       | Default     | Description                                                      |
| ------------------------ | ---------- | ----------- | ---------------------------------------------------------------- |
| `ignoreInTests`          | `boolean`  | `true`      | Skip promise checks in test files                                |
| `ignoreVoidExpressions`  | `boolean`  | `true`      | Skip promises in void expressions (`void work()` is a deliberate discard) |
| `requirePromiseEvidence` | `boolean`  | `true`      | Report only calls the file shows return a Promise                |
| `promiseReturning`       | `string[]` | `['fetch']` | Names that return a Promise and cannot be resolved from the file |

### What counts as a promise

With `requirePromiseEvidence` (the default) a call is a promise only when the
file shows it: a function declared `async` in scope, `new Promise(…)`, a
`Promise` static, a `.then(…)` chain, a parameter annotated to return a
`Promise`, or a name listed in `promiseReturning`. An unknown call
(`fetchUserData(id)` imported from elsewhere) is not reported unless you list it.

### What counts as handled

`.catch(handler)`, `.then(onFulfilled, onRejected)`, a `.catch` below a
`.finally`, `await` (the rejection propagates to the caller), `return`, and
holding the value (assigning it, `Promise.all([...])`). A `try` block catches a
rejection only through an `await` inside it: `try { save(); } catch {}` has left
the block by the time `save()` rejects, and is reported.

With type information (`parserOptions.projectService`), a call inside a `try` block that has a `catch` is also reported when its type is a promise or other thenable, even if the function is imported and nothing in the file shows it:

```ts
import { save } from './store'; // returns Promise<void>

try {
  save(); // reported: the catch cannot see a rejection
} catch (error) {
  log(error);
}
```

Without type information, or for a value typed `any`, the file's own evidence decides as before.

## Examples

### ❌ Incorrect

```typescript
// Unhandled promise rejection
async function fetchUserData(id) {
  /* … */
}
fetchUserData(userId);

// try without await does not catch the rejection
try {
  fetchUserData(userId);
} catch (error) {
  logger.error(error);
}

// Promise chain without error handling
apiCall().then(processData).then(saveToDatabase);

// Async function without await or error handling
async function processOrder(orderId) {
  validateOrder(orderId); // Promise not handled
  return orderId;
}
```

### ✅ Correct

```typescript
// Handle with .catch()
fetchUserData(userId).catch((error) => {
  logger.error('Failed to fetch user data', { userId, error });
});

// Complete promise chain
apiCall()
  .then(processData)
  .then(saveToDatabase)
  .catch((error) => {
    logger.error('API pipeline failed', { error });
  });

// Use try/catch in async functions
async function processOrder(orderId) {
  try {
    await validateOrder(orderId);
    return orderId;
  } catch (error) {
    logger.error('Order validation failed', { orderId, error });
    throw error;
  }
}

// Or use await at the call site
async function handleOrder(orderId) {
  await processOrder(orderId); // Error will propagate
}
```

## Configuration Examples

### Basic Usage

```javascript
// eslint.config.mjs
export default [
  {
    rules: {
      'reliability/no-unhandled-promise': 'error',
    },
  },
];
```

### Ignore Test Files

```javascript
{
  rules: {
    'reliability/no-unhandled-promise': ['error', {
      ignoreInTests: true  // Default: true
    }]
  }
}
```

### Strict Mode (No Exceptions)

```javascript
{
  rules: {
    'reliability/no-unhandled-promise': ['error', {
      ignoreInTests: false,
      ignoreVoidExpressions: false
    }]
  }
}
```

## LLM-Optimized Output

```
🚨 [CWE-1024](https://cwe.mitre.org/data/definitions/1024.html) | Unhandled promise rejection detected | HIGH
   Fix: Add .catch() handler or use try/catch | https://rules.sonarsource.com/javascript/RSPEC-4635/

Suggestions:
  🔧 Add .catch(error => { ... })
  🔄 Use try/catch block
  ⚡ Use await in async function
```

## Advanced Usage

### Integration with Error Boundaries

```typescript
// React component with error boundary
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Handle async errors from promises
    logger.error('React error boundary caught error', {
      error: error.message,
      componentStack: errorInfo.componentStack
    });
  }
}

// Usage
<ErrorBoundary>
  <AsyncComponent />
</ErrorBoundary>
```

### Global Unhandled Rejection Handler

```typescript
// Global handler for truly unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled promise rejection', {
    reason,
    promise: promise.toString(),
  });
  // Don't exit process in production
});
```

## When Not To Use

| Scenario         | Recommendation                  |
| ---------------- | ------------------------------- |
| 🧪 Prototyping   | Disable or use warning level    |
| 📚 Tutorials     | Add to ignorePatterns           |
| 🔧 Build Scripts | Use ignorePatterns: ['scripts'] |

## Comparison with Alternatives

| Feature               | no-unhandled-promise | eslint-plugin-promise | ESLint built-in |
| --------------------- | -------------------- | --------------------- | --------------- |
| **Promise Detection** | ✅ Static analysis   | ✅ Runtime checks     | ❌ No           |
| **Auto-Fix**          | ❌ No                | ❌ No                 | ❌ No           |
| **LLM-Optimized**     | ✅ Yes               | ❌ No                 | ❌ No           |
| **Customizable**      | ✅ Yes               | ⚠️ Limited            | ❌ No           |

## Error Message Format

```
🚨 [CWE-1024](https://cwe.mitre.org/data/definitions/1024.html) | Unhandled promise rejection detected | HIGH
   Fix: Add .catch() handler or use try/catch | https://rules.sonarsource.com/javascript/RSPEC-4635/
```

## Related Rules

- [`no-silent-errors`](./no-silent-errors.md) - Detects empty catch blocks
- [`no-missing-error-context`](./no-missing-error-context.md) - Requires error context information

## Further Reading

- **[Promise Error Handling](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises#error_handling)** - MDN Promise error handling guide
- **[Async/Await Best Practices](https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Asynchronous/Async_await)** - MDN async/await guide
- **[Node.js Error Handling](https://nodejs.org/api/errors.html)** - Node.js error handling documentation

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
