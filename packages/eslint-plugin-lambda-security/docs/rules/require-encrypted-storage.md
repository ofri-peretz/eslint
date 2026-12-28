---
title: require-encrypted-storage
description: Require encryption at rest on CDK volumes, file systems and search domains
tags: ['security', 'aws', 'cdk', 'encryption', 'cwe-311']
category: security
severity: medium
cwe: CWE-311
autofix: false
---

> **Keywords:** require-encrypted-storage, aws, cdk, infrastructure as code, lambda, CWE-311
> **CWE:** [CWE-311](https://cwe.mitre.org/data/definitions/311.html)

<!-- @rule-summary -->

Require encryption at rest on CDK volumes, file systems and search domains
<!-- @/rule-summary -->

Reports an EBS volume, EFS file system or OpenSearch domain created without encryption at rest. This rule is part of [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security) and provides LLM-optimized error messages.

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

**Vulnerability:** Data written to an unencrypted volume, file system or search domain is stored in clear text on the underlying hardware and in every snapshot.

**Risk:** A leaked snapshot or a decommissioned disk exposes the data, and compliance regimes (PCI, HIPAA, SOC 2) treat missing encryption at rest as a finding.

## Rule Details

| Construct                                                | Reported when                                                   |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| `ec2.Volume`, `ec2.CfnVolume`                            | `encrypted` is `false` or absent                                |
| `efs.FileSystem`                                         | `encrypted` is `false` (the L2 construct encrypts by default)   |
| `efs.CfnFileSystem`                                      | `encrypted` is `false` or absent                                |
| `opensearchservice.Domain`, `elasticsearch.Domain`       | `encryptionAtRest` is absent, `enabled: false`, or empty        |
| `opensearchservice.CfnDomain`, `elasticsearch.CfnDomain` | `encryptionAtRestOptions` is absent, `enabled: false`, or empty |

A KMS key given without `enabled` counts as encrypted: the key is the opt-in. A prop built from a variable, or a props object with a spread that does not name the property, is not reported because the value is not known.

Constructs are resolved to `aws-cdk-lib` (`aws-cdk-lib/aws-<service>`, the `aws_<service>` namespace, or `@aws-cdk/aws-<service>`) by import, not by name, so a class of the same name from another package is not reported. The rule runs only in files with AWS evidence, and skips test files.

RDS instances and clusters and SageMaker notebook instances are checked too. An
Aurora member, a replica or a restored snapshot inherits its source's encryption
and is not reported.

## Examples

### ❌ Incorrect

```ts
new ec2.Volume(this, 'Data', { availabilityZone: 'us-east-1a', size });
new efs.FileSystem(this, 'Fs', { vpc, encrypted: false });
```

### ✅ Correct

```ts
new ec2.Volume(this, 'Data', {
  availabilityZone: 'us-east-1a',
  size,
  encrypted: true,
});
new efs.FileSystem(this, 'Fs', { vpc });
```

## Options

This rule has no options.

## When Not To Use It

When a stack-wide aspect or an account-level default (EBS encryption by default) already enforces encryption and you want one source of truth.

## Related Rules

- [`no-secrets-in-env`](./no-secrets-in-env.md)
- [`no-public-database-instance`](./no-public-database-instance.md)

## Known False Negatives

- **Values from variables:** `encrypted: flag` is skipped because its value is not known.
- **Other storage:** RDS, SNS and SQS encryption, and S3 buckets, are not covered here.
- **Aspects and account defaults:** encryption turned on outside the construct is not seen, which can only add findings, never hide one.

## Further Reading

- [AWS: Amazon EBS encryption](https://docs.aws.amazon.com/ebs/latest/userguide/ebs-encryption.html)
- [CWE-311](https://cwe.mitre.org/data/definitions/311.html)
