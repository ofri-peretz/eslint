// Model of eslint-plugin-modernization/prefer-bigint-literals.
// Written from docs/rules/prefer-bigint-literals.md: Prefer a `123n` literal over `BigInt(123)` when the value is a constant integer.
module prefer_bigint_literals {
  type Shape = Number | String | Hex | Variable | Fraction | Negative | Literal | Member

  pure def reports(s: Shape): bool =
    Set(Number, String, Hex).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Number, String, Hex, Variable, Fraction, Negative, Literal, Member).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
