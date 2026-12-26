// Model of eslint-plugin-maintainability/no-unnecessary-nested-ternary.
// Written from docs/rules/no-unnecessary-nested-ternary.md: nested ternaries that merge into one test are reported.
module no_unnecessary_nested_ternary {
  type Shape = SharedElse | SharedThen | SubscriptRead | ThreeValues | InCondition | DifferentQuotes

  pure def reports(s: Shape): bool = Set(SharedElse, SharedThen, SubscriptRead).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(SharedElse, SharedThen, SubscriptRead, ThreeValues, InCondition, DifferentQuotes).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
