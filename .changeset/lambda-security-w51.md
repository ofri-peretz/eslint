---
'eslint-plugin-lambda-security': minor
---

Add CDK checks: `require-encrypted-storage`, `no-public-api-gateway-method` and `no-public-database-instance`. `no-overly-permissive-iam-policy` now also reads CDK `PolicyStatement`s, including privilege escalation and public principals.
