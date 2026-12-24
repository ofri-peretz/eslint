---
title: no-exposed-debug-endpoints
description: Identifies potential debug, administration, or testing endpoints that are often left exposed in production environmen...
tags: ['security', 'express']
category: security
severity: medium
cwe: CWE-489
owasp: 'A05:2021'
autofix: false
---

> **Keywords:** debug endpoint, admin path, exposed routes, express security, CWE-489, OWASP M8, test endpoints, health checks, information disclosure, unauthorized access, server security

<!-- @rule-summary -->

Identifies potential debug, administration, or testing endpoints that are often left exposed in production environmen...
<!-- @/rule-summary -->

**CWE:** [CWE-489](https://cwe.mitre.org/data/definitions/489.html)  
**OWASP Mobile:** [OWASP Mobile Top 10 M8](https://owasp.org/www-project-mobile-top-10/)

Identifies potential debug, administration, or testing endpoints that are often left exposed in production environments without proper authentication. This rule is part of [`eslint-plugin-express-security`](https://www.npmjs.com/package/eslint-plugin-express-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **💡 Provides LLM-optimized guidance** | **⚠️ Set to error in `recommended`**

## Quick Summary

| Aspect            | Details                                                                   |
| ----------------- | ------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-489](https://cwe.mitre.org/data/definitions/489.html) (Active Debug) |
| **Severity**      | 🟠 HIGH (security misconfiguration)                                       |
| **Auto-Fix**      | ❌ Not available (requires manual review/auth implementation)             |
| **Category**      | Security                                                                  |
| **ESLint MCP**    | ✅ Optimized for ESLint MCP integration                                   |
| **Best For**      | Node.js applications, Express servers, API Gateways                       |

## Vulnerability and Risk

**Vulnerability:** Debugging and administrative interfaces provide powerful capabilities for developers to inspect or modify system state. If these are not removed or correctly secured before production, they become high-value targets for attackers.

**Risk:**

- **Information Leakage:** `/debug` or `/health` endpoints often leak environment variables, memory usage, or internal system configurations.
- **Unauthorized Actions:** `/admin` or `/test` endpoints may allow resetting databases, creating administrative users, or bypassing business logic.
- **System Compromise:** Attackers can use information gathered from these endpoints to plan more sophisticated attacks or directly manipulate the system.

## Rule Details

This rule scans for route _registrations_ in Express-like frameworks (`app.get`, `router.use`, …) whose path argument is a string literal matching a known sensitive path. A string literal that merely equals a debug path in some other position — a constant, a redirect target, a comparison — is **not** reported: it is not an exposed endpoint.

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
    A["📝 Detect Route Registration"] --> B{Path Literal Matches Debug Pattern?}
    B -->|Yes| C[🔍 Analyze Context]
    B -->|No| D[✅ Safe - Skip]

    C --> E{Common Debug/Admin Path?}
    E -->|/debug, /admin| F[🚨 High Priority Warning]
    E -->|/test, /health| G[⚠️ Reliability Check]

    F --> H[🚨 Report with LLM guidance]
    G --> H
```

## Error Message Format

The rule provides **LLM-optimized error messages** with actionable security guidance:

```text
🔒 CWE-489 OWASP:M8 | Exposed Debug Endpoint detected | HIGH [SOC2,PCI-DSS]
   Fix: Remove debug endpoints from production or add authentication | https://cwe.mitre.org/data/definitions/489.html
```

## Configuration

| Option             | Type       | Default                        | Description                                                                              |
| :----------------- | :--------- | :----------------------------- | :--------------------------------------------------------------------------------------- |
| `endpoints`        | `string[]` | `['/debug', ...]`              | Custom list of debug/admin endpoints to flag                                             |
| `appReceiverNames` | `string[]` | `['app', 'router', 'express']` | Identifiers that hold the Express app or a router, matched exactly. Replaces the default |
| `ignoreFiles`      | `string[]` | `[]`                           | Globs (`**/test/**`) or path substrings of files to ignore                               |

### Example Configuration

```json
{
  "rules": {
    "express-security/no-exposed-debug-endpoints": [
      "error",
      {
        "endpoints": ["/internal-monitor", "/dev-shell"],
        "ignoreFiles": ["**/test/**"]
      }
    ]
  }
}
```

## Examples

### ❌ Incorrect

```typescript
// ❌ Express route using a debug path
app.get('/debug', (req, res) => {
  res.json(process.memoryUsage());
});

// ❌ Admin panel exposed on a predictable path
router.use('/admin', adminController);

// ❌ Testing endpoints left in code
express.post('/test/reset-state', (req, res) => {
  db.clearAll();
});

// ❌ Any route-registration method, not just get/post/use
app.delete('/admin/users/:id', handler);

// ❌ Chained route builder
app.route('/admin').get(listUsers).delete(removeUser);
```

### ✅ Correct

```typescript
// ✅ Standard production API endpoint
app.get('/api/v1/profile', (req, res) => {
  res.send('User profile');
});

// ✅ Using non-sensitive path names for internal monitoring
app.get('/status-check', (req, res) => {
  res.send('OK');
});

// ✅ Routes that do not use the reserved debug keywords
router.post('/login', authHandler);

// ✅ Passing path via variable (Not detected by static analysis)
const PATH = '/api/v1/health';
app.get(PATH, handler);

// ✅ Bare string literals are not endpoints — constants, redirect targets
//    and comparisons are never reported
const ADMIN_PATH = '/admin';
res.redirect('/admin');
if (req.path === '/health') return next();

// ✅ `app.get(name)` with a single argument reads an application setting,
//    it does not register a route
const configured = app.get('/debug');
```

### Registered outside production only

A route inside an `if` that holds only outside production is not reported:
`process.env.NODE_ENV === 'development'` (or `'dev'`, `'test'`, `'local'`),
`process.env.NODE_ENV !== 'production'`, either half of an `&&`, or a call to a
helper, in the same file or a relative import, that returns one of those.

```js
import { isDevEnv } from '../src/util'; // returns process.env.NODE_ENV === 'development'
if (isDevEnv()) {
  app.post('/test-webhook', echo); // ✅ never registered in production
}
```

The `else` branch, an `||`, and a helper whose return value the rule cannot read are
still reported. So are an `async` or generator helper, whose Promise or iterator is always
truthy, and a `process` that is a local object rather than the Node global.

## Security Impact

| Vulnerability             | CWE | OWASP    | CVSS | Impact                       |
| ------------------------- | --- | -------- | ---- | ---------------------------- |
| Active Debug Code         | 489 | M8:2024  | 7.5  | Information Disclosure       |
| Security Misconfiguration | 16  | A05:2021 | 6.5  | Unauthorized Access          |
| Information Exposure      | 200 | A01:2021 | 5.3  | Leak of internal system info |

## Why This Matters

### Real-World Exploits

In 2018, a major social network left a `/debug` endpoint active that allowed developers to generate access tokens for any user. Attackers discovered this and used it to compromise millions of accounts. Similarly, `/health` endpoints in Kubernetes environments often leak AWS keys or internal IPs if not strictly restricted.

### Prevention Strategy

1. **Environment-Based Swapping**: Only register debug routes if `process.env.NODE_ENV === 'development'`.
2. **Dedicated Admin Port**: Run administrative interfaces on a different port behind a VPN.
3. **Strict Authentication**: Ensure any `/admin` or `/debug` route is guarded by mandatory, high-entropy authentication (JWT, Session, or API Key).
4. **Build-Time Stripping**: Use build tools to remove test and debug files entirely from the production bundle.

## Migration Guide

### Phase 1: Audit

Enable the rule as a warning to identify existing debug and admin endpoints.

### Phase 2: Implementation

Add authentication middleware to all flagged `/admin` routes. Move `/debug` logic behind an environment check.

### Phase 3: Enforcement

Set the rule to `error` to prevent new unauthenticated debug endpoints from entering the codebase.

## Comparison with Alternatives

| Feature                    | no-exposed-debug-endpoints | eslint-plugin-security | standard ESLint |
| -------------------------- | -------------------------- | ---------------------- | --------------- |
| **Debug Path Detection**   | ✅ Comprehenive            | ❌ No                  | ❌ No           |
| **Admin Route Awareness**  | ✅ Yes                     | ❌ No                  | ❌ No           |
| **LLM-Optimized Messages** | ✅ Yes                     | ❌ No                  | ❌ No           |
| **Node.js/Express Native** | ✅ Yes                     | ⚠️ Generic             | ❌ No           |

## Related Rules

- [`no-verbose-error-messages`](./no-verbose-error-messages.md) - Prevents leaking stack traces.
- [`no-pii-in-logs`](./no-pii-in-logs.md) - Prevents leaking user data in logs.
- [`detect-object-injection`](./detect-object-injection.md) - Prevents prototype pollution in admin logic.

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Values from Variables

**Why**: Values stored in variables are not traced by this rule.

```typescript
// ❌ NOT DETECTED
const path = '/debug';
app.get(path, handler);
```

### Dynamic Patterns

**Why**: Dynamic code paths cannot be statically analyzed.

```typescript
// ❌ NOT DETECTED
app[method]('/admin', handler);
```

### Third-Party Middleware

**Why**: External library route registrations are not analyzed.

```typescript
// ❌ NOT DETECTED
swaggerUi.register('/api-docs', app);
```

## Health probes

`/health` is reported unless its handler is provably a probe: a health route that returns memory,
configuration or dependency detail is a disclosure. A route registered as `(path, handler)` whose
inline handler only sends **data written in the source** through its own response parameter
(`res.json({ status: 'ok' })`, `res.sendStatus(200)`, `res.status(200).send('OK')`) is excused:
it has no way to carry `process`, `os`, configuration or a stack. Any other shape still reports
whatever the path says: a named or imported handler, a middleware before the handler, a
variable, a spread, a template substitution, a branch, or a path that also names `/debug` or
`/admin`. A `/test` route behind auth middleware is not modelled and still reports; disable
the rule there explicitly.

Separately, a path segment spelled as a **probe** is the load-balancer
contract and is excused: `health-check`, `healthcheck`, `health_check`, `healthz`
(case-insensitive). The segment is removed before matching, so `/health-check/debug` still
reaches `/debug`.

The spelling is excused only when nothing shows the handler reporting on the host:

- an **inline handler that reads the global `process`** (`res.json(process.env)`,
  `process.memoryUsage()`; a configured global counts, a local declaration that shadows it does not),
  **a binding of the `process` module** (`import runtime from 'node:process'`) or **a binding of the `os` module**
  is an information endpoint whatever the path is called, and still reports;
- a handler this file cannot read (an imported router mounted at `/health-check`) is excused by the
  spelling alone, which is the limit of what is provable here;
- an `endpoints` list you configure is matched against the route as written, so
  `endpoints: ['/healthz']` reports `/healthz`.

## Further Reading

- **[CWE-489: Active Debug Code](https://cwe.mitre.org/data/definitions/489.html)**
- **[OWASP Mobile Top 10 M8: Security Misconfiguration](https://owasp.org/www-project-mobile-top-10/)**
- **[Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)**

## ⚙️ Options

| Option             | Type       | Default                      | Description                                                                              |
| ------------------ | ---------- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| `endpoints`        | `string[]` | —                            | Custom list of debug/admin endpoints to flag                                             |
| `appReceiverNames` | `string[]` | `["app","router","express"]` | Identifiers that hold the Express app or a router, matched exactly. Replaces the default |
| `ignoreFiles`      | `string[]` | —                            | List of files or patterns to ignore                                                      |
