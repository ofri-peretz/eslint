// Model of eslint-plugin-maintainability/no-nested-switch.
// Written from docs/rules/no-nested-switch.md: a switch inside another switch is reported, even through a function.
module no_nested_switch {
  type Shape = Flat | Sequential | Nested | ThroughFunction

  pure def reports(s: Shape): bool = Set(Nested, ThroughFunction).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Flat, Sequential, Nested, ThroughFunction).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
