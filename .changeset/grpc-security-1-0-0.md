---
'eslint-plugin-grpc-security': major
'oxlint-plugin-grpc-security': major
---

feat(grpc-security): 1.0.0, the rule set and its options are stable

No rule or option changes from 0.5.0. From 1.0.0, renaming or removing a rule, moving a rule into `recommended`, or changing an option's default is a major release. The eight rules are `no-credential-metadata-logging`, `no-error-detail-leak`, `no-identity-from-metadata`, `no-insecure-channel-credentials`, `no-insecure-server-credentials`, `no-unbounded-message-size`, `no-unguarded-reflection` and `require-call-deadline`.

## Migration

Nothing to change: the rules, options and configs are the same as 0.5.0. Bump the range.

```diff
- "eslint-plugin-grpc-security": "^0.5.0"
+ "eslint-plugin-grpc-security": "^1.0.0"
```
