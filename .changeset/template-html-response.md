---
'eslint-plugin-secure-coding': minor
---

feat: `no-improper-sanitization` reports HTML built with a template literal

``res.send(`<h1>${req.query.n}</h1>`)`` is now reported the way
`res.send('<h1>' + req.query.n + '</h1>')` already was, for `send`, `write` and `end` on a response a
handler receives. It stays silent when every value is escaped or constant, when the text holds no HTML,
and for tagged templates, and it reports once per call.

A choice between constants (`ok ? 'yes' : 'no'`), a number conversion, a mapped list of escaped items
and a helper in the same file that writes `&lt;` now count as safe text in concatenations too.
