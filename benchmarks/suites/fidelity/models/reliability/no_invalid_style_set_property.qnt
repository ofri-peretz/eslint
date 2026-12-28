// Model of eslint-plugin-reliability/no-invalid-style-set-property.
// setProperty takes CSS names, and priority as its own argument.
module no_invalid_style_set_property {
  type Input = Camel | Important | Bracket | Kebab | Variable | Store

  pure def reports(i: Input): bool = Set(Camel, Important, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Camel, Important, Bracket, Kebab, Variable, Store).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
