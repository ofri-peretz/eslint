---
'eslint-plugin-express-security': patch
---

fix(express-security): `no-exposed-debug-endpoints` no longer reports a `/health` route whose inline handler only sends data written in the source

`app.get('/api/health', (req, res) => res.json({ status: 'ok' }))` has no way to carry the host, configuration or a stack, so it is not a debug endpoint. The decision is the handler's shape, not the path: a named or imported handler, a middleware before the handler, a variable, spread or template substitution, `process`/`os` reads, or a path that also names `/debug` or `/admin` still report. A `/test` route behind auth middleware is unchanged (the rule does not model middleware).
