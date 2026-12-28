---
title: require-encrypted-messaging
description: Require encryption at rest on CDK SNS topics and SQS queues
tags: ['security', 'aws', 'cdk', 'sns', 'sqs', 'cwe-311']
category: security
severity: medium
cwe: CWE-311
autofix: false
---

> **Keywords:** require-encrypted-messaging, aws, cdk, infrastructure as code, lambda, CWE-311
> **CWE:** [CWE-311](https://cwe.mitre.org/data/definitions/311.html)

<!-- @rule-summary -->

Require encryption at rest on CDK SNS topics and SQS queues
<!-- @/rule-summary -->

Require encryption at rest on CDK SNS topics and SQS queues. This rule is part of [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `error`**

## Quick Summary

| Aspect            | Details                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-311](https://cwe.mitre.org/data/definitions/311.html) (Missing Encryption of Sensitive Data) |
| **CVSS**          | 5.9 Medium                                                                                        |
| **Auto-Fix**      | None                                                                                              |
| **Category**      | Security                                                                                          |
| **Best For**      | AWS CDK stacks that ship next to Lambda code                                                      |

## Vulnerability and Risk

**Vulnerability:** An SNS topic or SQS queue created without encryption keeps messages in clear text.

**Risk:** Messages are stored in clear text at rest.

## Rule Details

Checked on sns.Topic, sns.CfnTopic, sqs.Queue, sqs.CfnQueue. Constructs are resolved to `aws-cdk-lib` by import, not by name. The rule runs only in files with AWS evidence, and skips test files.

## Examples

### ❌ Incorrect

```ts
new sns.Topic(this, 'Orders');
```

### ✅ Correct

```ts
new sns.Topic(this, 'Orders', { masterKey: key });
```

## Options

This rule has no options.

## When Not To Use It

Queues and topics that only ever carry public data.

## Related Rules

- [`require-encrypted-storage`](./require-encrypted-storage.md)

## Known False Negatives

- `sqs.Queue` is encrypted by default, so only `QueueEncryption.UNENCRYPTED` is reported for it.

## Further Reading

- [CWE-311](https://cwe.mitre.org/data/definitions/311.html)
