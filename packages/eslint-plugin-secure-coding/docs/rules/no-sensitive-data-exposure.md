---
title: no-sensitive-data-exposure
description: "ESLint Rule: no-sensitive-data-exposure"
tags: ['security', 'core']
category: security
severity: medium
cwe: CWE-532
autofix: false
---

> **Keywords:** no sensitive data exposure, security, ESLint rule, JavaScript, TypeScript, CWE-532

<!-- @rule-summary -->
ESLint Rule: no-sensitive-data-exposure
<!-- @/rule-summary -->

**CWE:** [CWE-359](https://cwe.mitre.org/data/definitions/359.html)  
**OWASP Mobile:** [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/)

ESLint Rule: no-sensitive-data-exposure. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding).

## Quick Summary

| Aspect            | Details                                                                           |
| ----------------- | --------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-200](https://cwe.mitre.org/data/definitions/200.html) (Information Exposure) |
| **Severity**      | High (security vulnerability)                                                     |
| **Auto-Fix**      | ❌ No                                                                             |
| **Category**   | Security |
| **ESLint MCP**    | ✅ Optimized for ESLint MCP integration                                           |
| **Best For**      | Applications handling PII                                                         |

## Vulnerability and Risk

**Vulnerability:** Sensitive data exposure happens when an application inadequately protects sensitive information such as passwords, financial data, or health records.

**Risk:** Attackers can access this data to conduct identity theft, credit card fraud, or further attacks on the system. It often leads to severe regulatory penalties (GDPR, PCI-DSS compliance failure).

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
⚠️ CWE-532 OWASP:A09 CVSS:5.3 | Log Information Exposure detected | MEDIUM [GDPR,HIPAA,PCI-DSS,SOC2]
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A09_2021/
```

### Message Components

| Component | Purpose | Example |
| :--- | :--- | :--- |
| **Risk Standards** | Security benchmarks | [CWE-532](https://cwe.mitre.org/data/definitions/532.html) [OWASP:A09](https://owasp.org/Top10/A09_2021-Injection/) [CVSS:5.3](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description** | Specific vulnerability | `Log Information Exposure detected` |
| **Severity & Compliance** | Impact assessment | `MEDIUM [GDPR,HIPAA,PCI-DSS,SOC2]` |
| **Fix Instruction** | Actionable remediation | `Follow the remediation steps below` |
| **Technical Truth** | Official reference | [OWASP Top 10](https://owasp.org/Top10/A09_2021-Injection/) |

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
    A[🔍 Detect no sensitive data exposure] --> B{Valid pattern?}
    B -->|❌ No| C[🚨 Report violation]
    B -->|✅ Yes| D[✅ Pass]

    classDef startNode fill:#f0fdf4,stroke:#16a34a,stroke-width:2px,color:#1f2937
    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#1f2937

    class A startNode
    class C errorNode
```

### Why This Matters

| Issue                        | Impact           | Solution            |
| ---------------------------- | ---------------- | ------------------- |
| 🔒 **Security/Code Quality** | [Specific issue] | [Solution approach] |
| 🐛 **Maintainability**       | [Impact]         | [Fix]               |
| ⚡ **Performance**           | [Impact]         | [Optimization]      |

## Configuration

**No configuration options available.**

## Examples

The evidence is the VALUE being logged or thrown, never a word in the prose
around it: an identifier, a property or an object key whose name says it holds a
secret (followed one binding hop, and through a local object literal), or a
string literal that writes a credential out (`'password: hunter2'`). A label —
`token:`, `password=`, `API key:` — in front of a value the rule cannot name is
prose and is not reported.

### ❌ Incorrect

```typescript
console.log(`access token: ${accessToken}`); // the value is named accessToken
throw new Error('password: ' + password); // the value is named password
logger.error('rejected', { deliveryId, apiKey }); // structured field holding a key
console.log(user.password); // a property that holds a password
console.log('password: hunter2'); // a literal that writes the credential out
```

### ✅ Correct

```typescript
console.log(`Using resumption token: ${lastEventId}`); // an event id under a label
console.log(`  Token: ${authServerUrl}api/auth/mcp/token`); // an endpoint URL
console.log('Set your API key:\n  export ANTHROPIC_API_KEY=your-api-key-here'); // help text
throw new Error(`Failed to fetch access token: ${error.message}`); // a diagnostic
console.log('token length', token.length); // a size, not the token
```

## Configuration Examples

### Basic Usage

```javascript
// eslint.config.mjs
export default [
  {
    rules: {
      'secure-coding/no-sensitive-data-exposure': 'error',
    },
  },
];
```

## LLM-Optimized Output

```
🚨 no sensitive data exposure | Description | MEDIUM
   Fix: Suggestion | Reference
```

## Related Rules

- [`rule-name`](./rule-name.md) - Description

## Reported Even When Intended

A generated demo password printed as a startup banner —
``console.log(`Password: ${DEMO_USER_CREDENTIALS.password}`)`` — is still a
credential in a log stream, and intent is not visible to a linter. It is
reported; suppress it inline where the banner is wanted.

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### A Label in Front of an Unnamed Value

**Why**: A label is prose. Until 2026-11 the rule reported `token: ${t}` on the
label alone; on the MCP TypeScript SDK's examples that produced four findings
and no leak (an SSE event id, an endpoint URL, help text naming an env var).
The value must now name the secret itself.

```typescript
// ❌ NOT DETECTED - the label says token, the value is named t
console.log(`access token: ${t}`);
```

**Mitigation**: Name values after what they hold (`accessToken`), which is also
what makes the leak visible in review.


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

- A command-line tool whose job is to print a credential for the person who asked, such as a `login` command that shows the token it just created. The output goes to that person's terminal, not a shared log. Disable the one line.
- Test files and fixtures that log dummy secrets like `'password: hunter2'`. Disable the rule for those files in your ESLint config.
- A startup banner with a generated demo credential. The rule reports it by design (see "Reported Even When Intended"), so suppress it inline where you want it.

```js
// eslint-disable-next-line secure-coding/no-sensitive-data-exposure -- CLI prints the new token to the user's own terminal
console.log(`Your token: ${newToken}`);
```

## Further Reading

- **[OWASP Selective Data Exposure](https://owasp.org/www-community/vulnerabilities/Sensitive_Data_Exposure)** - Guidelines
- **[CWE-200: Exposure of Sensitive Information to an Unauthorized Actor](https://cwe.mitre.org/data/definitions/200.html)** - Official CWE entry

## ⚙️ Options

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `sensitivePatterns` | `string[]` | `["password","passwd","secret","token","access_token","auth_token","ssn","credit_card","creditcard","api_key","apikey","secret_key","private_key","encryption_key"]` | Sensitive data patterns |
| `checkConsoleLog` | `boolean` | `true` | Check console.log statements |
| `checkErrorMessages` | `boolean` | `true` | Check error messages |
| `descriptorSegments` | `string[]` | `["msg","message","error","err","label","prompt","hint","description","desc","regex","pattern","placeholder","warning","notice","id","ids","name","path","count","length","size","type","kind"]` | Trailing name segments that describe a secret rather than hold one, so `apiKeyMsg` and `passwordError` are not reported. Compared as the whole FINAL segment of the name, never as a substring. Replaces the built-in list. |
| `additionalDescriptorSegments` | `string[]` | `[]` | Extra descriptor segments, on top of `descriptorSegments`. |
