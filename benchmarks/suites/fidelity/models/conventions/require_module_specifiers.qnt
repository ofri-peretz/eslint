// Model of eslint-plugin-conventions/require-module-specifiers.
// Written from docs/rules/require-module-specifiers.md: Disallow `import {} from 'x'` and `export {} from 'x'`.
module require_module_specifiers {
  type Shape = EmptyImport | DefaultEmpty | EmptyExport | SideEffect | Named | Marker

  pure def reports(s: Shape): bool =
    Set(EmptyImport, DefaultEmpty, EmptyExport).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(EmptyImport, DefaultEmpty, EmptyExport, SideEffect, Named, Marker).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
