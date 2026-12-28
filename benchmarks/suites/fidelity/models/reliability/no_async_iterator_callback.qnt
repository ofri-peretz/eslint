// Model of eslint-plugin-reliability/no-async-iterator-callback.
// A synchronous iterator helper does not await its callback.
module no_async_iterator_callback {
  type Input = Values | Bracket | Array | SyncCallback | Unknown

  pure def reports(i: Input): bool = Set(Values, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Values, Bracket, Array, SyncCallback, Unknown).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
