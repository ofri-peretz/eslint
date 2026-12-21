// Model of eslint-plugin-maintainability/expression-complexity.
// Written from docs/rules/expression-complexity.md: more than 3 conditional operators in one expression are reported; calls, objects, JSX and functions start a new count.
module expression_complexity {
  type Shape = Three | Four | Nullish | CallArgumentResets | TernaryMix

  pure def reports(s: Shape): bool = Set(Four, TernaryMix).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Three, Four, Nullish, CallArgumentResets, TernaryMix).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
