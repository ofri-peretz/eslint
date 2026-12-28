// Model of eslint-plugin-reliability/no-incomplete-accessor-override.
// Overriding half of an accessor pair hides the inherited other half.
module no_incomplete_accessor_override {
  type Input = GetOnly | SetOnly | Both | ReadOnly | Imported

  pure def reports(i: Input): bool = Set(GetOnly, SetOnly).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(GetOnly, SetOnly, Both, ReadOnly, Imported).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
