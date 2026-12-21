// Model of eslint-plugin-maintainability/no-unnecessary-boolean-comparison.
// Written from docs/rules/no-unnecessary-boolean-comparison.md: A strict comparison of a negation or a comparison result against a boolean literal repeats the value already held. Loose equality, plain identifiers and comparisons of two literals are left alone.
module no_unnecessary_boolean_comparison {
  type Scenario = NegatedEqTrue | ComparisonFalse | ReversedNegated | PlainVariable | LooseEquality | LiteralOther

  pure def reports(c: Scenario): bool =
    Set(NegatedEqTrue, ComparisonFalse, ReversedNegated).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(NegatedEqTrue, ComparisonFalse, ReversedNegated, PlainVariable, LooseEquality, LiteralOther).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
