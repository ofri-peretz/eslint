// Model of eslint-plugin-maintainability/no-useless-override.
// Written from docs/rules/no-useless-override.md.
module no_useless_override {
  type Shape = Forward | Named | Ctor | Extra | Reordered | Async | Documented

  pure def reports(s: Shape): bool = Set(Forward).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Forward, Named, Ctor, Extra, Reordered, Async, Documented).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
