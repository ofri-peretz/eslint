---
'eslint-plugin-secure-coding': minor
---

feat: `no-improper-sanitization` reports HTML built in a variable or sent with `res.end`

`const h = '<p>' + req.query.q; res.send(h)` and `res.end('<p>' + req.query.q)` are now reported the way
`res.send('<p>' + req.query.q)` already was. A local variable is followed through `+=`, branches and
callbacks to `send`, `write` or `end`. A call that is already reported gets no extra report. It stays silent
when the value is escaped before or while it is joined, when the text holds no HTML, and for a bare parameter.
