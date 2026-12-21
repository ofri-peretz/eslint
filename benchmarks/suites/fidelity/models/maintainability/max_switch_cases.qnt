// Model of eslint-plugin-maintainability/max-switch-cases.
// Written from docs/rules/max-switch-cases.md: a switch is reported when it has more than 30 non-empty cases (default).
module max_switch_cases {
  type Shape = Few | Exactly30 | Over30 | EmptyFallthrough

  pure def reports(s: Shape): bool = Set(Over30).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Few, Exactly30, Over30, EmptyFallthrough).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
