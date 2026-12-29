---
'eslint-plugin-node-security': minor
---

feat: `detect-non-literal-fs-filename` reports `res.sendFile` and `res.download` with a request path

`res.sendFile(path.join(__dirname, 'files', req.query.f))` and `res.download('files/' + req.query.f)` let a
visitor read files outside the folder, and are now reported like the same path given to `fs.readFile`.
It stays silent with the `root` option, `path.basename()`, a constant path, and for `sendFile` on anything
that is not the handler's response parameter.
