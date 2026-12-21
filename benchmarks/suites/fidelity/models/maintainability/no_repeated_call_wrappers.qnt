// Model of eslint-plugin-maintainability/no-repeated-call-wrappers.
// Written from docs/rules/no-repeated-call-wrappers.md: a function whose every call is wrapped in the same conversion reports.
module no_repeated_call_wrappers {
  type Scenario = StringTwice | NewTwice | SingleCall | MixedWrappers | Shadowed

  pure def reports(c: Scenario): bool =
    Set(StringTwice, NewTwice).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(StringTwice, NewTwice, SingleCall, MixedWrappers, Shadowed).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
