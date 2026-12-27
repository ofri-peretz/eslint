// Model of eslint-plugin-reliability/no-declarations-before-early-exit.
// A declaration an early exit never reads can move below the exit.
module no_declarations_before_early_exit {
  type Input = Return | Throw | ReadByExit | Ordered | Hook

  pure def reports(i: Input): bool = Set(Return, Throw).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Return, Throw, ReadByExit, Ordered, Hook).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
