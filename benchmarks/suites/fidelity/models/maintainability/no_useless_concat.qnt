// Model of eslint-plugin-maintainability/no-useless-concat.
// Written from docs/rules/no-useless-concat.md.
module no_useless_concat {
  type Shape = OneLine | Templates | SplitLines | Variable | Numbers | Placeholder

  pure def reports(s: Shape): bool = Set(OneLine, Templates).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(OneLine, Templates, SplitLines, Variable, Numbers, Placeholder).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
