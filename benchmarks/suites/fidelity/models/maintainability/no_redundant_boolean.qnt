// Model of eslint-plugin-maintainability/no-redundant-boolean.
// Written from docs/rules/no-redundant-boolean.md: a boolean literal in a loose comparison, a negation or a boolean context is reported.
module no_redundant_boolean {
  type Shape = StrictEquals | LooseTrue | NegatedLiteral | AndInIf | OrInValue

  pure def reports(s: Shape): bool = Set(LooseTrue, NegatedLiteral, AndInIf).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(StrictEquals, LooseTrue, NegatedLiteral, AndInIf, OrInValue).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
