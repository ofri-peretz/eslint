// Model of eslint-plugin-reliability/no-invalid-response-options.
// A status out of range, or a body with a null-body status, throws.
module no_invalid_response_options {
  type Input = Range | Body | Ok | NullBody | Unknown

  pure def reports(i: Input): bool = Set(Range, Body).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Range, Body, Ok, NullBody, Unknown).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
