// Model of eslint-plugin-reliability/no-invalid-argument-count.
// A built-in called with fewer or more arguments than it takes.
module no_invalid_argument_count {
  type Input = TooMany | TooFew | Bracket | Right | Spread | Shadowed

  pure def reports(i: Input): bool = Set(TooMany, TooFew, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(TooMany, TooFew, Bracket, Right, Spread, Shadowed).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
