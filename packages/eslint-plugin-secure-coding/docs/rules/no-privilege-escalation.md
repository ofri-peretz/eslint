---
title: no-privilege-escalation
description: Detects potential privilege escalation vulnerabilities where user input is used to assign roles or permissions withou...
tags: ['security', 'core']
category: security
severity: medium
cwe: CWE-269
autofix: false
---

> **Keywords:** privilege escalation, CWE-269, security, ESLint rule, role assignment, permission bypass, access control, user input, role checks, LLM-optimized, code security

<!-- @rule-summary -->
Detects potential privilege escalation vulnerabilities where user input is used to assign roles or permissions withou...
<!-- @/rule-summary -->

**CWE:** [CWE-269](https://cwe.mitre.org/data/definitions/269.html)  
**OWASP Mobile:** [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/)

Detects potential privilege escalation vulnerabilities where user input is used to assign roles or permissions without proper validation. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding) and provides LLM-optimized error messages that AI assistants can automatically fix.

⚠️ This rule **_warns_** by default in the `recommended` config.

## Quick Summary

| Aspect            | Details                                                                  |
| ----------------- | ------------------------------------------------------------------------ |
| **CWE Reference** | CWE-269 (Improper Privilege Management)                                  |
| **Severity**      | High (security vulnerability)                                            |
| **Auto-Fix**      | ❌ No (requires manual role check implementation)                        |
| **Category**   | Security |
| **ESLint MCP**    | ✅ Optimized for ESLint MCP integration                                  |
| **Best For**      | All applications with role-based access control, user management systems |

## Vulnerability and Risk

**Vulnerability:** Privilege escalation (specifically vertical privilege escalation) occurs when an attacker can access resources or functions reserved for higher-privileged users (like admins) by manipulating inputs used in role assignment or authorization checks.

**Risk:** Attackers can grant themselves administrative privileges, accessing unauthorized data, deleting critical resources, or taking full control of the application.

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
🔒 CWE-269 OWASP:A01 CVSS:8.8 | Improper Privilege Management detected | HIGH [SOC2,PCI-DSS,HIPAA,GDPR,ISO27001]
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A01_2021/
```

### Message Components

| Component | Purpose | Example |
| :--- | :--- | :--- |
| **Risk Standards** | Security benchmarks | [CWE-269](https://cwe.mitre.org/data/definitions/269.html) [OWASP:A01](https://owasp.org/Top10/A01_2021-Injection/) [CVSS:8.8](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description** | Specific vulnerability | `Improper Privilege Management detected` |
| **Severity & Compliance** | Impact assessment | `HIGH [SOC2,PCI-DSS,HIPAA,GDPR,ISO27001]` |
| **Fix Instruction** | Actionable remediation | `Follow the remediation steps below` |
| **Technical Truth** | Official reference | [OWASP Top 10](https://owasp.org/Top10/A01_2021-Injection/) |

## Rule Details

Privilege escalation occurs when user input is used to assign roles or permissions without proper authorization checks. This rule detects assignments and operations that modify user privileges using unvalidated user input.

### Why This Matters

| Issue                      | Impact                              | Solution                             |
| -------------------------- | ----------------------------------- | ------------------------------------ |
| 🔒 **Security**            | Users can escalate their privileges | Add role validation checks           |
| 🐛 **Unauthorized Access** | Bypass access controls              | Verify permissions before assignment |
| 🔐 **Data Breach**         | Access to sensitive data            | Enforce role-based access            |
| 📊 **Compliance**          | Violates security standards         | Validate all privilege changes       |

## Detection Patterns

The rule detects:

- **Role assignments from user input**: `user.role = req.body.role`
- **Permission assignments**: `user.permission = req.query.permission`
- **Privilege operations with user input**: `grant(user, req.body.permission)`, `setRole(user, req.query.role)`
- **Common privilege properties**: `role`, `permission`, `privilege`, `access`, `level`
- **Common privilege operations**: `setRole`, `grant`, `revoke`, `elevate`, `promote`, `updateRole`

## Examples

### ❌ Incorrect

```typescript
// Role assignment from user input without validation
app.put('/api/users/:id', (req, res) => {
  user.role = req.body.role; // ❌ No role check
  // User can set themselves as admin
});

// Permission assignment from query params
app.post('/api/permissions', (req, res) => {
  user.permission = req.query.permission; // ❌ No validation
  // User can grant themselves permissions
});

// Privilege operation with user input
app.post('/api/grant', (req, res) => {
  grant(user, req.body.permission); // ❌ No authorization check
  // User can grant themselves privileges
});
```

### ✅ Correct

```typescript
if (hasRole(user, "admin")) { user.role = req.body.role; }
```

## Configuration

### Default Configuration

```json
{
  "secure-coding/no-privilege-escalation": "warn"
}
```

### Options

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `allowInTests` | `boolean` | `false` | Allow privilege escalation patterns in test files |
| `testFilePattern` | `string` | — | Override which filenames `allowInTests` applies to. Null — the default — leaves it to the shared structural predicate. |
| `roleCheckPatterns` | `string[]` | `["hasRole","checkRole","isAdmin","isAuthorized","hasPermission","checkPermission","verifyRole","requireRole"]` | Role check patterns to recognize |
| `userInputPatterns` | `string[]` | `[]` | Additional user input patterns to check (regex strings) |
| `ignorePatterns` | `string[]` | `[]` | Additional patterns to ignore |
| `privilegeProperties` | `string[]` | `["role","permission","privilege","access"]` | Property names whose assignment is an authorisation decision, compared case-insensitively as an exact name. Replaces the built-in list. |
| `additionalPrivilegeProperties` | `string[]` | `[]` | Extra privilege property names, on top of `privilegeProperties`. |
| `privilegeTerms` | `string[]` | `["setRole","updateRole","elevate","grant role","grant permission","grant access","grant privilege","promote user","promote admin","revoke role","revoke permission","revoke access","revoke privilege"]` | Privilege operations, matched as whole words or whole consecutive phrases of a callee name — never as a substring. Replaces the built-in list. |
| `additionalPrivilegeTerms` | `string[]` | `[]` | Extra privilege operation terms, on top of `privilegeTerms`. |
| `barePrivilegeVerbs` | `string[]` | `["grant","promote","revoke"]` | Verbs that count only when they are the WHOLE callee name, because their ordinary English sense dominates otherwise. Replaces the built-in list. |
| `additionalBarePrivilegeVerbs` | `string[]` | `[]` | Extra bare privilege verbs, on top of `barePrivilegeVerbs`. |

### Example Configuration

```json
{
  "secure-coding/no-privilege-escalation": [
    "error",
    {
      "allowInTests": true,
      "roleCheckPatterns": ["hasRole", "checkRole", "myCustomCheck"],
      "userInputPatterns": ["customInput"],
      "ignorePatterns": ["user.role"]
    }
  ]
}
```

## Best Practices

1. **Always validate roles** before assigning privileges from user input
2. **Use role checks**: Implement `hasRole()`, `checkRole()`, or similar functions
3. **Principle of least privilege**: Only allow necessary privilege changes
4. **Audit logs**: Log all privilege changes for security auditing
5. **Separate concerns**: Keep role assignment logic separate from user input handling

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Values from Variables

**Why**: Values stored in variables are not traced.

```typescript
// ❌ NOT DETECTED - Value from variable
const value = userInput;
dangerousOperation(value);
```

**Mitigation**: Validate all user inputs.

### Wrapper Functions

**Why**: Custom wrappers not recognized.

```typescript
// ❌ NOT DETECTED - Wrapper
myWrapper(userInput); // Uses dangerous API internally
```

**Mitigation**: Apply rule to wrapper implementations.

### Dynamic Invocation

**Why**: Dynamic calls not analyzed.

```typescript
// ❌ NOT DETECTED - Dynamic
obj[method](userInput);
```

**Mitigation**: Avoid dynamic method invocation.

## When Not To Use It

- Test files that set roles on fake users on purpose. Set `allowInTests: true` so the rule skips them.
- Admin-only code where a separate guard already checks the caller's role before the write. The rule looks for role checks it recognizes, so a custom guard it does not know may still be reported. Disable that line with a reason.
- Scripts that seed or migrate data from a trusted file, not from a request.

```js
// eslint-disable-next-line secure-coding/no-privilege-escalation -- route is behind requireSuperAdmin()
user.role = req.body.role;
```

## Related Rules

- [`no-missing-authentication`](./no-missing-authentication.md) - Detects missing authentication checks
- [`no-unvalidated-user-input`](./no-unvalidated-user-input.md) - Detects unvalidated user input

## Resources

- [CWE-269: Improper Privilege Management](https://cwe.mitre.org/data/definitions/269.html)
- [OWASP: Improper Access Control](https://owasp.org/www-community/vulnerabilities/Improper_Access_Control)
- [OWASP: Privilege Escalation](https://owasp.org/www-community/attacks/Privilege_escalation)