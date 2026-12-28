---
title: require-secure-s3-bucket
description: Require CDK S3 buckets to block public access, enforce TLS and keep versions
tags: ['security', 'aws', 'cdk', 's3', 'cwe-284']
category: security
severity: high
cwe: CWE-284
autofix: false
---

> **Keywords:** require-secure-s3-bucket, aws, cdk, infrastructure as code, lambda, CWE-284
> **CWE:** [CWE-284](https://cwe.mitre.org/data/definitions/284.html)

<!-- @rule-summary -->

Require CDK S3 buckets to block public access, enforce TLS and keep versions
<!-- @/rule-summary -->

Require CDK S3 buckets to block public access, enforce TLS and keep versions. This rule is part of [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `error`**

## Quick Summary

| Aspect            | Details                                                                              |
| ----------------- | ------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-284](https://cwe.mitre.org/data/definitions/284.html) (Improper Access Control) |
| **CVSS**          | 7.5 High                                                                             |
| **Auto-Fix**      | None                                                                                 |
| **Category**      | Security                                                                             |
| **Best For**      | AWS CDK stacks that ship next to Lambda code                                         |

## Vulnerability and Risk

**Vulnerability:** CDK S3 buckets can be public, accept plain HTTP or keep no versions.

**Risk:** A public bucket is readable by anyone, one without TLS leaks objects in transit, and one without versions loses them on overwrite.

## Rule Details

Checked on s3.Bucket. Constructs are resolved to `aws-cdk-lib` by import, not by name. The rule runs only in files with AWS evidence, and skips test files.

## Examples

### ❌ Incorrect

```ts
new s3.Bucket(this, 'Logs', { publicReadAccess: true });
```

### ✅ Correct

```ts
new s3.Bucket(this, 'Logs', {
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
  enforceSSL: true,
  versioned: true,
});
```

## Options

This rule has no options.

## When Not To Use It

Public static-asset buckets that are served directly by design.

## Related Rules

- [`require-encrypted-storage`](./require-encrypted-storage.md)

## Known False Negatives

- Props passed as a variable or spread are not judged: the rule cannot see what they set.

## Further Reading

- [CWE-284](https://cwe.mitre.org/data/definitions/284.html)
