---
'eslint-plugin-secure-coding': minor
---

feat(secure-coding): `no-template-injection` follows request text held in a variable and accepts the project's own files

`const { t } = req.body; ejs.render(t)` and `const s = 'Hi ' + req.query.n; Handlebars.compile(s)` are now reported. A template read through `node:fs` from a path fixed in the code, such as `fs.readFileSync('views/a.hbs', 'utf8')`, is no longer reported.
