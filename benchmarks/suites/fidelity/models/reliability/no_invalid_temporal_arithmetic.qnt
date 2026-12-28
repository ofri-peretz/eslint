// Model of eslint-plugin-reliability/no-invalid-temporal-arithmetic.
// A Temporal value rejects units it does not carry.
module no_invalid_temporal_arithmetic {
  type Input = Days | Rounding | Bracket | Hours | Unknown

  pure def reports(i: Input): bool = Set(Days, Rounding, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Days, Rounding, Bracket, Hours, Unknown).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
