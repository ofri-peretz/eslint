// Model of eslint-plugin-reliability/no-conflicting-constraints.
// A minimum above its maximum leaves no valid value.
module no_conflicting_constraints {
  type Input = Lengths | Range | Equal | Spread | Component

  pure def reports(i: Input): bool = Set(Lengths, Range).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Lengths, Range, Equal, Spread, Component).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
