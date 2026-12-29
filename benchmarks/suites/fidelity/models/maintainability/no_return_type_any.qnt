// Model of eslint-plugin-maintainability/no-return-type-any.
// Written from docs/rules/no-return-type-any.md.
module no_return_type_any {
  type Shape = AllString | AllNumber | Typed | Mixed | Object

  pure def reports(s: Shape): bool = Set(AllString, AllNumber).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(AllString, AllNumber, Typed, Mixed, Object).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
