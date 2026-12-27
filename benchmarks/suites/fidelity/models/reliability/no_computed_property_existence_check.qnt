// Model of eslint-plugin-reliability/no-computed-property-existence-check.
// An existence test with a runtime key also matches inherited names.
module no_computed_property_existence_check {
  type Input = Truthy | In | HasOwn | Guarded | ForKeys | FixedKey | ArrayIndex

  pure def reports(i: Input): bool = Set(Truthy, In).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Truthy, In, HasOwn, Guarded, ForKeys, FixedKey, ArrayIndex).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
