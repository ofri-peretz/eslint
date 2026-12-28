// Model of eslint-plugin-reliability/no-invalid-boolean-attribute-value.
// A boolean attribute is on whatever its value says.
module no_invalid_boolean_attribute_value {
  type Input = FalseString | Bracket | Empty | OtherElement | Unknown

  pure def reports(i: Input): bool = Set(FalseString, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(FalseString, Bracket, Empty, OtherElement, Unknown).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
