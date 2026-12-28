// Model of eslint-plugin-reliability/no-error-property-assignment.
// Built-in error properties have their own constructor arguments.
module no_error_property_assignment {
  type Input = Message | Bracket | Custom | Plain | Caught

  pure def reports(i: Input): bool = Set(Message, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Message, Bracket, Custom, Plain, Caught).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
