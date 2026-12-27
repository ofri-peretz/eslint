---
title: no-public-api-gateway-method
description: Disallow API Gateway methods declared with AuthorizationType.NONE
tags: ['security', 'aws', 'cdk', 'api-gateway', 'authentication', 'cwe-306']
category: security
severity: high
cwe: CWE-306
autofix: false
---

> **Keywords:** no-public-api-gateway-method, aws, cdk, infrastructure as code, lambda, CWE-306
> **CWE:** [CWE-306](https://cwe.mitre.org/data/definitions/306.html)

<!-- @rule-summary -->

Disallow API Gateway methods declared with AuthorizationType.NONE
<!-- @/rule-summary -->

Reports an API Gateway method or route whose `authorizationType` is `NONE`. This rule is part of [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security) and provides LLM-optimized error messages.

**🚨 Security rule** | **Recommended: `error`**

## Quick Summary

| Aspect            | Details                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-306](https://cwe.mitre.org/data/definitions/306.html) (Missing Authentication for Critical Function) |
| **CVSS**          | 7.3 High                                                                                                  |
| **Auto-Fix**      | None                                                                                                      |
| **Category**      | Security                                                                                                  |
| **Best For**      | AWS CDK stacks that ship next to Lambda code                                                              |

## Vulnerability and Risk

**Vulnerability:** A method with no authorization is callable by anyone who finds the URL.

**Risk:** Anything behind the method, including the Lambda it invokes and the data that Lambda can reach, is public.

## Rule Details

Reported: `authorizationType: apigateway.AuthorizationType.NONE` in a method or API-default options, and the CloudFormation string `'NONE'` on `apigateway.CfnMethod` and `apigatewayv2.CfnRoute`.

Not reported: the `OPTIONS` verb, which CORS preflight sends without credentials; an absent `authorizationType`, because the API may set a default authorizer; a value built from a variable.

Constructs are resolved to `aws-cdk-lib` (`aws-cdk-lib/aws-<service>`, the `aws_<service>` namespace, or `@aws-cdk/aws-<service>`) by import, not by name, so a class of the same name from another package is not reported. The rule runs only in files with AWS evidence, and skips test files.

## Examples

### ❌ Incorrect

```ts
resource.addMethod('GET', integration, {
  authorizationType: apigateway.AuthorizationType.NONE,
});
```

### ✅ Correct

```ts
resource.addMethod('GET', integration, {
  authorizationType: apigateway.AuthorizationType.IAM,
});
```

## Options

This rule has no options.

## When Not To Use It

For an endpoint that is public by design, such as a health check or a login callback. Disable the rule on that line and say why.

## Related Rules

- [`no-missing-authorization-check`](./no-missing-authorization-check.md)
- [`no-permissive-cors-response`](./no-permissive-cors-response.md)

## Known False Negatives

- **Missing property:** a method with no `authorizationType` is not reported, since a default authorizer on the API may cover it.
- **Non-literal values:** an enum held in a variable is not followed.

## Further Reading

- [AWS: Controlling access to an API](https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-control-access-to-api.html)
- [CWE-306](https://cwe.mitre.org/data/definitions/306.html)
