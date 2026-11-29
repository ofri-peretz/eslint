---
'eslint-plugin-secure-coding': patch
'eslint-plugin-node-security': patch
---

fix: adoption-scan false positives in `no-sensitive-data-exposure` and `no-timing-unsafe-compare`

`no-sensitive-data-exposure` no longer reports a name for how a secret is reached or measured (`tokenEndpoint`, `tokenEndpointAuthMethod`, `originalTokenEstimate`, `apiKeySource`, `tokenInjectionMode`, `tokenPreference`, `isApiKeyOptional`), the field names of a secret object (`Object.keys(tokenData)`), a `Class.method:` log prefix, a descriptor property read off a secret-named receiver (`secretResult.error`, `token.clientId`), a value that is itself a name (`{ secret: record.name }`), or a page or continuation token. The secret itself, a `label: value` pair and the generated password stay reported. Archestra backend, non-test files: 161 findings to 7.

`no-timing-unsafe-compare` no longer reports a string transform of a request value against another request value (`authorization.replace(/^Bearer /, '')` against the `api-key` header), a value read back from a `Map` or `WeakMap` the file creates, or a pure function of server-held values (`sha256(fetchedBytes)`). A request value against a configured secret still reports. The suggested fix now says to compare `Buffer.from(s, 'utf16le')` values after a length check.

Remaining gap: a session id against a header value, a stored content hash against a request-supplied version, and an enum member imported from a package are still reported, because nothing in the file separates them from a credential.
