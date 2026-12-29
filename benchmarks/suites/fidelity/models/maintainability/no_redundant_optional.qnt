// Model of eslint-plugin-maintainability/no-redundant-optional.
// Written from docs/rules/no-redundant-optional.md.
module no_redundant_optional {
  type Shape = Interface | ClassField | Plain | Required | Nullable

  pure def reports(s: Shape): bool = Set(Interface, ClassField).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Interface, ClassField, Plain, Required, Nullable).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
