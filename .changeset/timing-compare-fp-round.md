---
'eslint-plugin-node-security': patch
---

fix: `no-timing-unsafe-compare` no longer reports a comparison no caller is timing

A string transform of a request value (`authorization.replace(/^Bearer /, '')`) against another request value is the caller's own value against itself. A value read back from a `Map` or `WeakMap` the file creates, and a pure function of server-held values (`sha256(fetchedBytes)`), are server-held. A request value against a configured secret still reports. The suggested fix now says to compare `Buffer.from(s, 'utf16le')` values after a length check, because `utf8` merges lone surrogates.

Remaining gap: a session id against a header value, a stored content hash against a request-supplied version and an enum member imported from a package are still reported, because nothing in the file separates them from a credential.
