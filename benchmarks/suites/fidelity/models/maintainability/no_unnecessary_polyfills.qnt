// Model of eslint-plugin-maintainability/no-unnecessary-polyfills.
// Written from docs/rules/no-unnecessary-polyfills.md: a package the targets already support natively is reported.
module no_unnecessary_polyfills {
  type Shape = ObjectAssign | PFinally | DynamicImport | NotInTable | ShadowedRequire | Native

  pure def reports(s: Shape): bool = Set(ObjectAssign, PFinally, DynamicImport).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ObjectAssign, PFinally, DynamicImport, NotInTable, ShadowedRequire, Native).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
