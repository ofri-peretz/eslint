---
'eslint-plugin-secure-coding': patch
---

fix: `no-sensitive-data-exposure` no longer reports a name for how a secret is reached or measured

A logged `tokenEndpoint`, `tokenEndpointAuthMethod`, `originalTokenEstimate`, `apiKeySource`, `tokenInjectionMode`, `tokenPreference` or `isApiKeyOptional` names a credential and holds something else, as does the field-name list of a secret object (`Object.keys(tokenData)`), a `Class.method:` log prefix (`AccountModel.setPassword: completed`), a descriptor property read off a secret-named receiver (`secretResult.error`, `token.clientId`), a value that is itself a name (`{ secret: record.name }`) and a page or continuation token (`nextPageToken`). None is reported now. The secret itself, a `label: value` pair and a generated password stay reported. Archestra backend, non-test files: 161 findings to 7.

Remaining gap: a token prefix (`tokenValue.substring(0, 14)`) is still reported, since it writes part of a credential to the log.
