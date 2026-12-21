// Model of eslint-plugin-maintainability/max-nested-calls.
// Written from docs/rules/max-nested-calls.md: `a(b(c(d())))` reads inside-out. A call (or `new`) is nested one level for each call it is an argument of. A function, class, static block or JSX boundary starts the count again. The default maximum is 3.
module max_nested_calls {
  type Scenario = ThreeDeep | FourDeep | Chain | CallbackResets | NewCounts

  pure def reports(c: Scenario): bool =
    Set(FourDeep, NewCounts).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(ThreeDeep, FourDeep, Chain, CallbackResets, NewCounts).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
