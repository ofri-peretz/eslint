// Model of eslint-plugin-conventions/no-empty-file.
// Written from docs/rules/no-empty-file.md: a file holding nothing but whitespace, comments,
// directives such as 'use strict', or empty statements is reported. Not reported: a file
// with any statement, declaration, import or export, including `export {}`.
module no_empty_file {
  type Content = Blank | LineOnly | BlockOnly | UseStrict | EmptyStatement | Mixed
    | ExportEmpty | Statement | Import
  type Padding = Tight | Padded

  pure def reports(c: Content): bool =
    Set(Blank, LineOnly, BlockOnly, UseStrict, EmptyStatement, Mixed).contains(c)

  var content: Content
  var padding: Padding
  var verdict: bool

  action step = {
    nondet c = Set(Blank, LineOnly, BlockOnly, UseStrict, EmptyStatement, Mixed,
                   ExportEmpty, Statement, Import).oneOf()
    nondet p = Set(Tight, Padded).oneOf()
    all { content' = c, padding' = p, verdict' = reports(c) }
  }

  action init = step
}
