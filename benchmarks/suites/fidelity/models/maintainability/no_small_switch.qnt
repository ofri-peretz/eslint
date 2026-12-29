// Model of eslint-plugin-maintainability/no-small-switch.
// Written from docs/rules/no-small-switch.md.
module no_small_switch {
  type Shape = OneCase | CaseAndDefault | Three | Grouped | Exhaustive

  pure def reports(s: Shape): bool = Set(OneCase, CaseAndDefault).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(OneCase, CaseAndDefault, Three, Grouped, Exhaustive).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
