// Model of eslint-plugin-modernization/prefer-combined-guards.
// Written from docs/rules/prefer-combined-guards.md: Prefer one guard with `||` over consecutive `if` statements that exit the same way.
module prefer_combined_guards {
  type Shape = TwoReturns | TwoContinues | DifferentValues | Separated | Combined | ElseBranch

  pure def reports(s: Shape): bool =
    Set(TwoReturns, TwoContinues).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(TwoReturns, TwoContinues, DifferentValues, Separated, Combined, ElseBranch).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
