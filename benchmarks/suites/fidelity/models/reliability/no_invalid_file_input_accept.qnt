// Model of eslint-plugin-reliability/no-invalid-file-input-accept.
// A malformed `accept` entry filters nothing.
module no_invalid_file_input_accept {
  type Input = NoDot | Wildcard | Valid | Text | Component

  pure def reports(i: Input): bool = Set(NoDot, Wildcard).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(NoDot, Wildcard, Valid, Text, Component).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
