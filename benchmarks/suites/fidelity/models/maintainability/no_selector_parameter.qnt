// Model of eslint-plugin-maintainability/no-selector-parameter.
// Written from docs/rules/no-selector-parameter.md.
module no_selector_parameter {
  type Shape = Branches | Default | Partial | Value | NotBoolean | Callback

  pure def reports(s: Shape): bool = Set(Branches, Default).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Branches, Default, Partial, Value, NotBoolean, Callback).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
