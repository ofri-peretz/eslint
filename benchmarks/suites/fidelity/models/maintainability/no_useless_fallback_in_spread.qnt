// Model of eslint-plugin-maintainability/no-useless-fallback-in-spread.
// Written from docs/rules/no-useless-fallback-in-spread.md: an empty object fallback inside an object spread is reported.
module no_useless_fallback_in_spread {
  type Shape = Or | Nullish | Plain | NonEmpty | And | Created

  pure def reports(s: Shape): bool = Set(Or, Nullish).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Or, Nullish, Plain, NonEmpty, And, Created).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
