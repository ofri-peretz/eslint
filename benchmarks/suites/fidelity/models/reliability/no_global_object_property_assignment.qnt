// Model of eslint-plugin-reliability/no-global-object-property-assignment.
// Assigning a property on the global object leaks state.
module no_global_object_property_assignment {
  type Input = Window | Bracket | Shadowed | Read

  pure def reports(i: Input): bool = Set(Window, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Window, Bracket, Shadowed, Read).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
