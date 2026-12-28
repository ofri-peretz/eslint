---
title: no-public-database-instance
description: Disallow RDS and DMS instances that are publicly accessible or placed in a public subnet
tags: ['security', 'aws', 'cdk', 'rds', 'dms', 'cwe-284']
category: security
severity: high
cwe: CWE-284
autofix: false
---

> **Keywords:** no-public-database-instance, aws, cdk, infrastructure as code, lambda, CWE-284
> **CWE:** [CWE-284](https://cwe.mitre.org/data/definitions/284.html)

<!-- @rule-summary -->

Disallow RDS and DMS instances that are publicly accessible or placed in a public subnet
<!-- @/rule-summary -->

Reports an RDS or DMS instance that is set publicly accessible or placed in a public subnet. This rule is part of [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security) and provides LLM-optimized error messages.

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

**Vulnerability:** A database with `publiclyAccessible: true`, or one in a public subnet, resolves to a public address that any host on the internet can reach.

**Risk:** Credential stuffing and unpatched-engine exploits then run straight against the database, with the security group as the only barrier.

## Rule Details

Reported on `rds.DatabaseInstance`, `DatabaseInstanceReadReplica`, `DatabaseCluster`, `CfnDBInstance` and `dms.CfnReplicationInstance`:

- `publiclyAccessible: true`
- `vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC }`

Constructs are resolved to `aws-cdk-lib` (`aws-cdk-lib/aws-<service>`, the `aws_<service>` namespace, or `@aws-cdk/aws-<service>`) by import, not by name, so a class of the same name from another package is not reported. The rule runs only in files with AWS evidence, and skips test files.

## Examples

### ❌ Incorrect

```ts
new rds.DatabaseInstance(this, 'Db', { engine, vpc, publiclyAccessible: true });
```

### ✅ Correct

```ts
new rds.DatabaseInstance(this, 'Db', {
  engine,
  vpc,
  vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
});
```

## Options

This rule has no options.

## When Not To Use It

For a throwaway demo database in a sandbox account.

## Related Rules

- [`require-encrypted-storage`](./require-encrypted-storage.md)

## Known False Negatives

- **Network layer:** a security group that opens the port, or an instance placed in a subnet chosen by variable, is not examined.
- **Values from variables:** `publiclyAccessible: flag` is skipped.

## Further Reading

- [AWS: Working with a DB instance in a VPC](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_VPC.WorkingWithRDSInstanceinaVPC.html)
- [CWE-284](https://cwe.mitre.org/data/definitions/284.html)
