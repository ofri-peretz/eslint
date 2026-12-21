---
title: no-pii-in-logs
description: Prevent personally identifiable information (PII) — emails, SSNs, credit cards, phone numbers — from reaching console / logger output.
tags: ['security', 'secure-coding', 'pii', 'logging', 'gdpr']
category: security
cwe: CWE-359
autofix: suggestions
---

> **Keywords:** no-pii-in-logs, PII, GDPR, HIPAA, CCPA, console.log, logger, email, SSN, credit card, phone number, CWE-359, ESLint rule
> **CWE:** [CWE-359: Exposure of Private Personal Information to an Unauthorized Actor](https://cwe.mitre.org/data/definitions/359.html)

<!-- @rule-summary -->

Prevent personally identifiable information (PII) — emails, SSNs, credit cards, phone numbers — from reaching `console.*` or logger output. Logs are routinely shipped to third-party platforms (Datadog, Sentry, CloudWatch) and indexed by people who never had access authorization for that data.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding).

## Quick Summary

| Aspect       | Details                                                       |
| ------------ | ------------------------------------------------------------- |
| **Severity** | High (Security / Compliance — GDPR Art. 32, HIPAA §164.312)   |
| **Auto-Fix** | 💡 Suggestions (redact, hash, or replace with stable user id) |
| **Category** | Secure Coding                                                 |
| **CWE**      | [CWE-359](https://cwe.mitre.org/data/definitions/359.html)    |
| **Best For** | Any service that handles user data and ships logs off-host    |

## Why this matters

Application logs are the highest-volume, lowest-trust egress channel in most production services. By default they are:

- Shipped to vendors (Datadog, Sentry, Splunk, Loki, ELK) — broadening the trust boundary.
- Retained for weeks to months — long enough that a breach years from now still discloses today's data.
- Read by anyone with engineering oncall — not the access-controlled subset that touches the user record itself.

GDPR Article 32 (security of processing) and HIPAA §164.312 (technical safeguards) both treat log-leaked PII as a reportable incident. Most breach disclosures in 2024–2025 traced the data exposure to a logger, not a database.

## What the rule detects

The rule flags PII patterns whether they enter the log call as a literal, a templated string, or a member access on an `user`/`person`/`account` identifier:

| Pattern                         | Detected as                          |
| :------------------------------ | :----------------------------------- |
| Hard-coded email regex match    | `email`                              |
| `user.email`, `account.ssn`     | inferred via identifier shape        |
| `JSON.stringify(user)`          | a whole person record, serialized    |
| `+user.phone`, `user.ssn * 1`   | a numeric conversion keeps the value |
| 13–19 digit number passing Luhn | `credit-card`                        |
| US SSN (`\d{3}-\d{2}-\d{4}`)    | `ssn`                                |

The sinks are `console.log` / `error` / `warn` / `info` (configurable through
`consoleMethods`) and every level method — `trace`, `debug`, `verbose`, `info`,
`log`, `warn`, `error`, `fatal` — of a logger receiver: `logger.info(…)`,
`log.warn(…)`, `this.logger.error(…)` (receiver names configurable through
`loggers`).

## Examples

### ❌ Incorrect

```js
console.log('user signed in', user.email, user.phone);
logger.info(`payment from ${customer.creditCard}`);
console.error('lookup failed for SSN', record.ssn);

// PII concealed in JSON.stringify still gets logged
logger.debug(JSON.stringify(user));
```

### ✅ Correct

```js
import { redactPii, hashStable } from '@/lib/pii';

console.log('user signed in', { userId: user.id });
logger.info('payment authorised', { customerId: hashStable(customer.id) });
console.error('lookup failed', { ssnHash: hashStable(record.ssn) });

// Or use a structured logger that redacts known PII fields by allowlist
logger.debug({ user: redactPii(user) });
```

## Error Message Format

```text
🔒 SECURE-CODING CWE-359 | PII detected in log argument | HIGH
   Fix: Replace the PII payload with a stable opaque id (UUID, hash) or pass through a redacting logger before emission.
```

## Known False Negatives

- Custom logger wrappers called as bare functions (`logEvent(…)`, `audit(…)`, `track(…)`) are not sinks. A logger OBJECT under another name is added through the `additionalLoggers` option; receivers not on the list are skipped.
- A hard-coded phone number in a log line is not detected: phone formats overlap with order numbers and support lines too much to judge from text.
- PII reached via aliasing (`const e = user.email; log(e);`) is tracked one assignment hop; deeper chains require type-aware enabling.
- PII embedded inside an HTTP request body that incidentally surfaces in an error message (e.g. `JSON.stringify(req.body)` in a `catch` block) is not always reached without type info.

## When Not To Use It

- Test files and fixtures that log fake users, such as `user.email = 'test@example.com'`. Disable the rule for those files in your ESLint config.
- Code whose logger already redacts PII fields before output. The rule cannot see inside your logger, so disable the one line with a reason.
- Internal tools whose logs never leave an access-controlled machine and that you are allowed to keep personal data in.

```js
// eslint-disable-next-line secure-coding/no-pii-in-logs -- logger redacts `email` before it ships
logger.info('signed in', user.email);
```

## Options

| Option                     | Type       | Default                                                        | Description                                                                                                                                                                      |
| -------------------------- | ---------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `consoleMethods`           | `string[]` | `["log","error","warn","info"]`                                | `console` methods treated as a log sink, matched as an exact method name. Replaces the built-in list.                                                                            |
| `additionalConsoleMethods` | `string[]` | `[]`                                                           | Extra `console` methods, on top of `consoleMethods`.                                                                                                                             |
| `piiTerms`                 | `string[]` | `["email","ssn","password","credit card","phone"]`             | Field vocabulary, matched as WHOLE WORDS of an identifier — never as a substring. Multi-word terms such as "credit card" match consecutive segments. Replaces the built-in list. |
| `additionalPiiTerms`       | `string[]` | `[]`                                                           | Extra PII field terms, on top of `piiTerms`.                                                                                                                                     |
| `piiLabels`                | `string[]` | `["email:","ssn:","password:","credit card:","creditcard:"]`   | String literals that are EXACTLY a field label announcing the next argument. Compared case-insensitively after trimming. Replaces the built-in list.                             |
| `additionalPiiLabels`      | `string[]` | `[]`                                                           | Extra field labels, on top of `piiLabels`.                                                                                                                                       |
| `loggers`                  | `string[]` | `["logger","log"]`                                             | Receiver names that denote an application logger (`logger.info`, `this.logger.error`); every level method on one is a log sink. Replaces the built-in list.                      |
| `additionalLoggers`        | `string[]` | `[]`                                                           | Extra logger receiver names, on top of `loggers`.                                                                                                                                |
| `piiRecords`               | `string[]` | `["user","person","customer","account","applicant","patient"]` | Words naming a whole person record, matched as WHOLE WORDS of an identifier. `JSON.stringify` of one is reported. Replaces the built-in list.                                    |
| `additionalPiiRecords`     | `string[]` | `[]`                                                           | Extra person-record words, on top of `piiRecords`.                                                                                                                               |

Example: add your own logger name and PII field word on top of the defaults.

```js
{
  rules: {
    'secure-coding/no-pii-in-logs': ['error', {
      additionalLoggers: ['audit'],
      additionalPiiTerms: ['passport'],
    }],
  },
}
```
