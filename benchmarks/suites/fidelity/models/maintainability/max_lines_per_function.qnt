// Model of eslint-plugin-maintainability/max-lines-per-function.
// Written from docs/rules/max-lines-per-function.md.
module max_lines_per_function {
  type Shape = Over | Arrow | AtLimit | Comments | Iife | Component

  pure def reports(s: Shape): bool = Set(Over, Arrow).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Over, Arrow, AtLimit, Comments, Iife, Component).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
