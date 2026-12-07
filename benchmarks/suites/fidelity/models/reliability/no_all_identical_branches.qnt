// Model of eslint-plugin-reliability/no-all-identical-branches.
// Every branch of a conditional runs the same code, so the condition decides
// nothing. Reported: if/else and if/else-if/else with one body everywhere, a switch
// whose cases and default share one body, a ternary with equal arms. Not reported:
// a chain without a final else, a switch without default, differing bodies, and
// all-empty branches.
module no_all_identical_branches {
  type Shape = IfElse | Chain | SwitchDefault | Ternary | NoElse | NoDefault | Differ | Empty

  pure def reports(s: Shape): bool = Set(IfElse, Chain, SwitchDefault, Ternary).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(IfElse, Chain, SwitchDefault, Ternary, NoElse, NoDefault, Differ, Empty).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
