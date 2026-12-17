// Model of eslint-plugin-conventions/require-module-attributes.
// Written from docs/rules/require-module-attributes.md: Disallow an empty import attributes clause (`with {}`).
module require_module_attributes {
  type Shape = EmptyImport | EmptyExport | EmptyDynamic | Filled | NoClause | PlainDynamic

  pure def reports(s: Shape): bool =
    Set(EmptyImport, EmptyExport, EmptyDynamic).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(EmptyImport, EmptyExport, EmptyDynamic, Filled, NoClause, PlainDynamic).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
