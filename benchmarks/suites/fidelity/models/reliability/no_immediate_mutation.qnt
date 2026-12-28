// Model of eslint-plugin-reliability/no-immediate-mutation.
// A value mutated right after it is created can be created complete.
module no_immediate_mutation {
  type Input = Push | Bracket | SelfRead | Later

  pure def reports(i: Input): bool = Set(Push, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Push, Bracket, SelfRead, Later).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
