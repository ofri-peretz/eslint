---
'eslint-plugin-import-next': patch
---

fix(import-next): report whole-file findings at a fixed line, not the `Program` node's own loc

`unambiguous`, `no-unused-modules` and `max-dependencies` each report a file-level verdict by
calling `context.report` with the `Program` node. Under `@typescript-eslint/parser`, `Program`'s
own `loc` is excluded from a leading run of comments when nothing else precedes the first
statement, so the reported line moved past the file's actual start. oxlint's parser keeps
`Program` anchored at line 1, so the two engines disagreed on where (not whether) to report —
read as a false divergence by the oxlint parity bench.

All three now report at a fixed `{ line: 1, column: 0 }`, matching the existing pattern already
used elsewhere in this repo (e.g. `eslint-plugin-conventions`'s
`prefer-dependency-version-strategy`) for diagnostics that are about the whole file rather than
one node in it.
