---
'eslint-plugin-lambda-security': minor
---

`no-overly-permissive-iam-policy` reports more privilege escalation: `sts:AssumeRole` and
compute actions that carry a role, and escalation actions on every role, user or group of an
account.
