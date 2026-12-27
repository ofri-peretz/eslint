// Model of eslint-plugin-reliability/no-incorrect-query-selector.
// querySelectorAll to take the first match, or tested as a boolean.
module no_incorrect_query_selector {
  type Input = First | Bracket | Second | Array | Single

  pure def reports(i: Input): bool = Set(First, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(First, Bracket, Second, Array, Single).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
