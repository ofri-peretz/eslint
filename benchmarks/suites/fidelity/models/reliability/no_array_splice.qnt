// Model of eslint-plugin-reliability/no-array-splice.
// A local array changed by splice can be replaced by toSpliced.
module no_array_splice {
  type Input = Local | Bracket | Param | UsedResult | Escapes

  pure def reports(i: Input): bool = Set(Local, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Local, Bracket, Param, UsedResult, Escapes).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
