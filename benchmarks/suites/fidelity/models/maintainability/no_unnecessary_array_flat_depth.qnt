// Model of eslint-plugin-maintainability/no-unnecessary-array-flat-depth.
// Written from docs/rules/no-unnecessary-array-flat-depth.md: a literal 1 passed to flat() reports.
module no_unnecessary_array_flat_depth {
  type Scenario = Flat1 | Flat2 | FlatNone | FlatVariable | FlatInfinity

  pure def reports(c: Scenario): bool =
    Set(Flat1).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(Flat1, Flat2, FlatNone, FlatVariable, FlatInfinity).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
