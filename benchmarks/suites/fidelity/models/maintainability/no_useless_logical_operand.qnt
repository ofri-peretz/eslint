// Model of eslint-plugin-maintainability/no-useless-logical-operand.
// Written from docs/rules/no-useless-logical-operand.md: a boolean literal operand that never changes the result is reported.
module no_useless_logical_operand {
  type Shape = TrueAnd | FalseOr | AndTrueInIf | FalseAnd | ValueAndTrue | ValueOrFalse | Nullish

  pure def reports(s: Shape): bool = Set(TrueAnd, FalseOr, AndTrueInIf, FalseAnd).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(TrueAnd, FalseOr, AndTrueInIf, FalseAnd, ValueAndTrue, ValueOrFalse, Nullish).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
