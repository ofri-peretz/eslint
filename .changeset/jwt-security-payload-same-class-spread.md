---
'eslint-plugin-jwt-security': patch
---

fix(jwt-security): stop `no-sensitive-payload` reporting a spread of a same-class method's literal record

`sign({ ...user, sessionStartedAt })` was reported as a whole-record spread when `user` came from
`await this.authenticate(...)`, even though `authenticate` is a method of the same class whose only
`return` is an object literal of explicit claims. The rule now follows `this.method()` to that single
return and, when every key of the literal is visible and none is a sensitive field, treats the spread
as the claims it spells out. A sensitive key in the literal, a second return, or an opaque spread inside
it still reports, and an unresolvable spread behaves as before.

`no-timestamp-manipulation` is unchanged: whether an `ignoreExpiration: true` verify only names whose
sessions to revoke depends on what callers do with the returned identity, which no single file shows.
