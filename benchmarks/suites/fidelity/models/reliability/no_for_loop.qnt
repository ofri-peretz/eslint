// Model of eslint-plugin-reliability/no-for-loop.
// An index loop that only reads each element can be for-of.
module no_for_loop {
  type Input = Index | Bracket | Writes | IndexUsed | Step

  pure def reports(i: Input): bool = Set(Index, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Index, Bracket, Writes, IndexUsed, Step).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
