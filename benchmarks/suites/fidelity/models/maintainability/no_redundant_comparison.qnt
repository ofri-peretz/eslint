// Model of eslint-plugin-maintainability/no-redundant-comparison.
// Written from docs/rules/no-redundant-comparison.md: in `a === b && a === 1 && b === 1` the last comparison is implied by the others.
module no_redundant_comparison {
  type Scenario = Transitive | Independent | NoLink | Disjoint | NotAnd

  pure def reports(c: Scenario): bool =
    Set(Transitive).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(Transitive, Independent, NoLink, Disjoint, NotAnd).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
