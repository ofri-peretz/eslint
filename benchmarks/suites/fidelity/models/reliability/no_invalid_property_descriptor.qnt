// Model of eslint-plugin-reliability/no-invalid-property-descriptor.
// A descriptor that mixes kinds or has a non-callable accessor throws.
module no_invalid_property_descriptor {
  type Input = Mixed | Getter | Bracket | Data | Unknown

  pure def reports(i: Input): bool = Set(Mixed, Getter, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Mixed, Getter, Bracket, Data, Unknown).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
