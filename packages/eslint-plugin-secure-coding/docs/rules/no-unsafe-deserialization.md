---
title: no-unsafe-deserialization
description: Detects unsafe deserialization of untrusted data
tags: ['security', 'core']
category: security
severity: medium
cwe: CWE-502
autofix: false
---

> **Keywords:** unsafe deserialization, CWE-502, RCE, code execution, YAML, pickle, security

<!-- @rule-summary -->
Detects unsafe deserialization of untrusted data
<!-- @/rule-summary -->

**CWE:** [CWE-502](https://cwe.mitre.org/data/definitions/502.html)  
**OWASP Mobile:** [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/)

Detects unsafe deserialization of untrusted data. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding).

💼 This rule is set to **error** in the `recommended` config.

## Quick Summary

| Aspect            | Details                                                                             |
| ----------------- | ----------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-502](https://cwe.mitre.org/data/definitions/502.html) (Unsafe Deserialization) |
| **Severity**      | Critical (CVSS 9.8)                                                                 |
| **Auto-Fix**      | 💡 Suggestions available                                                            |
| **Category**   | Security |

## Value & investment case

> Why this rule pays for itself. Framework: [`cicd-impact/philosophy.md`](../../../../cicd-impact/philosophy.md).

| Dimension | Value |
| :--- | :--- |
| **CWE** | [CWE-502](https://cwe.mitre.org/data/definitions/502.html) — Deserialization of Untrusted Data (CVSS 9.8 — Critical) |
| **Feedback-loop tier** | Editor / pre-commit (sub-second) — cheapest layer per the [feedback-loop hierarchy](../../../../cicd-impact/philosophy.md#the-feedback-loop-hierarchy--why-a-high-end-static-analyzer-is-the-highest-leverage-investment) |
| **Defensive-layer leverage** | ~10× cheaper than unit-test · ~1,000× cheaper than production rollback · **10,000+× cheaper than disclosure** — RCE-class vulnerability sits at the highest tier of the cost-ratio table ([cost-ratio anchors](../../../../cicd-impact/philosophy.md#deliverability-axis--quality-risk-and-ma-diligence)) |
| **Niche relevance** | **Critical:** fintech, cybersecurity, infra/devtools (downstream RCE blast radius) · **High:** B2B SaaS, healthtech · **Medium:** B2C, marketplaces |
| **Investor-frame impact** | Insecure deserialization → Remote Code Execution (CVSS 9.8). One incident = full system compromise → mandatory disclosure → audit cycle restart → customer trust event. The single highest-leverage rule by counterfactual-value math: the catch costs ~$0; the unprevented bug costs the company. |

**Read also:** [`philosophy.md` §investor-frame](../../../../cicd-impact/philosophy.md#the-investor-frame--engineering-efficiency-as-a-portfolio-metric) · [`niche-presets.json`](../../../../cicd-impact/data/niche-presets.json) · [`analyzer-evaluation-framework.md`](../../../../cicd-impact/analyzer-evaluation-framework.md)

## Vulnerability and Risk

**Vulnerability:** Unsafe deserialization happens when an application accepts serialized objects from untrusted sources and deserializes them without validation.

**Risk:** Serialized data can contain malicious payloads that, upon deserialization, execute arbitrary code (Remote Code Execution - RCE), modify application logic, or cause Denial of Service (DoS). This is often considered one of the most critical security risks.

## Rule Details

Unsafe deserialization occurs when untrusted data is deserialized in a way that allows attackers to execute arbitrary code or manipulate application logic. This includes:

- Strings handed to `setTimeout`/`setInterval`, which the engine compiles
- YAML parsers that execute code
- JSON with prototype pollution
- Insecure serialization libraries

### What is NOT reported

Two exclusions were added in 2026-07 after a 1,470-file corpus run (webpack,
lodash, eslint-plugin-import, two NestJS boilerplates) produced 35 findings, all
of them false, all at CVSS 9.8 CRITICAL:

- **`setTimeout` / `setInterval` with a non-string first argument.** These are a
  code-execution sink only in their implied-`eval` form. `setTimeout(cb, 1000)`
  is a scheduler. The rule previously reported
  `await new Promise(resolve => setTimeout(resolve, 1000))` — an ordinary sleep
  — because `setTimeout` is on the dangerous-function list and `resolve` is an
  enclosing arrow-function parameter. `setTimeout("alert(" + userCode + ")", 100)`
  still reports.
- **Calls inside a deserializer implementation.** `super.deserialize(context)`,
  `this.deserialize(context)`, and any `x.deserialize(…)` sitting inside a
  function named `deserialize` / `unserialize` / `fromJSON` / `fromBuffer`. That
  is a class implementing a (de)serialization protocol and chaining to the next
  layer of it — webpack's `static deserialize(context)` factories account for 33
  of the 35 findings. A rule that cannot see the protocol cannot judge it.

### What counts as untrusted

A request read (`req.body`, `req.query.x`), a fetched body (`res.text()`,
`res.json()`), file contents (`fs.readFileSync(…)`), and any parameter of an
enclosing function — including one with a default value, `function run(code = '')`.
Taint travels through `+` concatenation, template literals, method calls on a
tainted receiver, a helper call with a tainted argument (spread arguments
included: `join(...req.body.parts)`), and `const`/`let` bindings. Arithmetic
does not carry it: `eval(req.body.n * 2)` evaluates a number.

A js-yaml `load` pinned to a safe schema is not reported however the key is
spelled: `{ schema: S }`, `{ 'schema': S }` and `{ ['schema']: S }` are one option.

### Why This Matters

| Issue                      | Impact                 | Solution                       |
| -------------------------- | ---------------------- | ------------------------------ |
| 💻 **RCE**                 | Full system compromise | Use safe deserializers         |
| 🎭 **Object Manipulation** | Logic bypass           | Validate before deserializing  |
| 🔓 **Auth Bypass**         | Unauthorized access    | Use JSON.parse() for JSON data |

## Examples

### ❌ Incorrect

```typescript
setTimeout('run(' + req.body.input + ')', 100); // a string the engine compiles
```

### ✅ Correct

```typescript
// Use JSON.parse() for JSON data
const data = JSON.parse(userInput);

// YAML with safeLoad
import yaml from 'js-yaml';
const config = yaml.safeLoad(userYaml);
// Or with explicit safe schema
const config = yaml.load(userYaml, { schema: yaml.SAFE_SCHEMA });

// Validate before deserialization
if (isValidJson(userInput)) {
  const data = JSON.parse(userInput);
}

// Use safe serialization libraries
import { safeDeserialize } from 'safe-serialize';
const obj = safeDeserialize(userInput);
```

## Configuration

```javascript
{
  rules: {
    'secure-coding/no-unsafe-deserialization': ['error', {
      dangerousFunctions: ['serialize.unserialize'],
    }]
  }
}
```

## Options

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `dangerousFunctions` | `string[]` | `["setTimeout","setInterval","unserialize","deserialize","parseUnsafe"]` | Functions that execute or deserialize untrusted input |
| `validationFunctions` | `string[]` | `["validateInput","sanitizeData","checkSchema","validateSchema"]` | No effect: accepted so existing configurations keep validating. The rule never read it. |
| `trustedSanitizers` | `string[]` | `[]` | Additional function names to consider as safe deserializers |
| `trustedAnnotations` | `string[]` | `[]` | Additional JSDoc annotations to consider as safe markers |
| `strictMode` | `boolean` | `false` | Disable all false positive detection (strict mode) |
| `safeYamlSchemas` | `string[]` | `["JSON_SCHEMA","CORE_SCHEMA","FAILSAFE_SCHEMA"]` | js-yaml schema exports that make `load` inert, matched against a resolved js-yaml binding. Add DEFAULT_SCHEMA on a repository pinned to js-yaml v4. Replaces the built-in list. |
| `additionalSafeYamlSchemas` | `string[]` | `[]` | Extra safe js-yaml schema exports, on top of `safeYamlSchemas`. |
| `nonExecutingPackages` | `string[]` | `["yaml","bson","cbor","msgpackr","@msgpack/msgpack","protobufjs"]` | Packages whose parse entry point cannot execute code or instantiate a payload-named type, matched against a resolved import binding. Replaces the built-in list. |
| `additionalNonExecutingPackages` | `string[]` | `[]` | Extra non-executing packages, on top of `nonExecutingPackages`. |

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
🔒 CWE-502 OWASP:A08 CVSS:9.8 | Deserialization of Untrusted Data detected | CRITICAL
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A08_2021/
```

### Message Components

| Component | Purpose | Example |
| :--- | :--- | :--- |
| **Risk Standards** | Security benchmarks | [CWE-502](https://cwe.mitre.org/data/definitions/502.html) [OWASP:A08](https://owasp.org/Top10/A08_2021-Injection/) [CVSS:9.8](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description** | Specific vulnerability | `Deserialization of Untrusted Data detected` |
| **Severity & Compliance** | Impact assessment | `CRITICAL` |
| **Fix Instruction** | Actionable remediation | `Follow the remediation steps below` |
| **Technical Truth** | Official reference | [OWASP Top 10](https://owasp.org/Top10/A08_2021-Injection/) |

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

- Code that implements a (de)serialization protocol, such as a class with its own `deserialize` method that hands off to the next layer. The rule already skips calls inside functions named `deserialize`, `unserialize`, `fromJSON` or `fromBuffer`, but a differently named layer may still be reported. Disable that line.
- A YAML load that you have checked is safe in a way the rule cannot see. Pinning a safe schema (`schema: JSON_SCHEMA`) is already recognized, so prefer that to a disable.
- Test files that feed fixed strings to these functions.

```js
// eslint-disable-next-line secure-coding/no-unsafe-deserialization -- input is our own signed cache blob, verified above
const state = deserialize(blob);
```

## Further Reading

- **[OWASP Deserialization](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/07-Input_Validation_Testing/16-Testing_for_Insecure_Deserialization)** - Testing guide
- **[CWE-502](https://cwe.mitre.org/data/definitions/502.html)** - Official CWE entry
- **[js-yaml Security](https://www.npmjs.com/package/js-yaml#security)** - YAML security

## Related Rules

- [`detect-eval-with-expression`](./detect-eval-with-expression.md) - owns `eval()` and the `Function` constructor (node-security); this rule does not report them
- [`detect-object-injection`](./detect-object-injection.md) - Prototype pollution