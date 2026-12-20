// Model of eslint-plugin-maintainability/max-switch-cases.
// Written from docs/rules/max-switch-cases.md: A `switch` with dozens of non-empty cases is a lookup table written as code. Cases that only fall through to the next one, and `default`, are not counted. The default maximum is 30; set `max` to change it.
module max_switch_cases {
  type Scenario = AtLimit | OverLimit | FallThroughOnly | DefaultNotCounted

  pure def reports(c: Scenario): bool =
    Set(OverLimit).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(AtLimit, OverLimit, FallThroughOnly, DefaultNotCounted).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
