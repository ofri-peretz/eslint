---
title: no-open-admin-port
description: Disallow security group rules that open SSH or RDP to any address
tags: ['security', 'aws', 'cdk', 'ec2', 'cwe-284']
category: security
severity: high
cwe: CWE-284
autofix: false
---

> **Keywords:** no-open-admin-port, aws, cdk, infrastructure as code, lambda, CWE-284
> **CWE:** [CWE-284](https://cwe.mitre.org/data/definitions/284.html)

<!-- @rule-summary -->

Disallow security group rules that open SSH or RDP to any address
<!-- @/rule-summary -->

Disallow security group rules that open SSH or RDP to any address. This rule is part of [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `error`**

## Quick Summary

| Aspect            | Details                                                                              |
| ----------------- | ------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-284](https://cwe.mitre.org/data/definitions/284.html) (Improper Access Control) |
| **CVSS**          | 8.1 High                                                                             |
| **Auto-Fix**      | None                                                                                 |
| **Category**      | Security                                                                             |
| **Best For**      | AWS CDK stacks that ship next to Lambda code                                         |

## Vulnerability and Risk

**Vulnerability:** A security group rule that opens SSH or RDP to every address exposes the host to the internet.

**Risk:** Internet-wide SSH or RDP is brute-forced and exploit-scanned continuously.

## Rule Details

Checked on ec2 security group ingress rules. Constructs are resolved to `aws-cdk-lib` by import, not by name. The rule runs only in files with AWS evidence, and skips test files.

## Examples

### ❌ Incorrect

```ts
sg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(22));
```

### ✅ Correct

```ts
sg.addIngressRule(ec2.Peer.ipv4(officeCidr), ec2.Port.tcp(22));
```

## Options

This rule has no options.

## When Not To Use It

A bastion host whose exposure is deliberate and monitored.

## Related Rules

- [`require-encrypted-storage`](./require-encrypted-storage.md)

## Known False Negatives

- Ports and CIDRs held in variables are not followed.

## Further Reading

- [CWE-284](https://cwe.mitre.org/data/definitions/284.html)
