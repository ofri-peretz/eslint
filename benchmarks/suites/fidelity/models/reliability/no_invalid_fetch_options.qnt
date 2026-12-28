// Model of eslint-plugin-reliability/no-invalid-fetch-options.
// A GET or HEAD request cannot carry a body.
module no_invalid_fetch_options {
  type Input = Get | Default | Bracket | Post | NullBody | Unknown

  pure def reports(i: Input): bool = Set(Get, Default, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Get, Default, Bracket, Post, NullBody, Unknown).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
