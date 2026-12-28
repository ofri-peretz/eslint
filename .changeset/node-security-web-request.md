---
'eslint-plugin-node-security': minor
---

feat: `no-ssrf` and `detect-non-literal-fs-filename` follow the values of a web `Request`

In a Next.js route handler, `new URL(request.url).searchParams.get('u')`, `request.nextUrl.searchParams.get('u')`
and `await request.json()` are now request values, the way Express `req.query` already was. The handler's
parameter decides, not a name: `new URL(CONFIG.base)` and `await response.json()` stay silent.

A check counts for the parameter it reads: checking `searchParams.get('mode')` does not silence
`fetch(searchParams.get('u'))`.
