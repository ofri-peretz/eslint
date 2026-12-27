// Model of eslint-plugin-reliability/no-break-in-nested-loop.
// `break` in a nested loop leaves only the inner loop.
module no_break_in_nested_loop {
  type Input = Inner | Single | Return | InnerFunction

  pure def reports(i: Input): bool = Set(Inner).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Inner, Single, Return, InnerFunction).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
