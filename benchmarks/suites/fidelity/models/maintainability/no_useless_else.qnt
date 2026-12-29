// Model of eslint-plugin-maintainability/no-useless-else.
// Written from docs/rules/no-useless-else.md.
module no_useless_else {
  type Shape = AfterReturn | AfterThrow | AfterContinue | FallThrough | NoElse | Collision

  pure def reports(s: Shape): bool = Set(AfterReturn, AfterThrow, AfterContinue, Collision).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(AfterReturn, AfterThrow, AfterContinue, FallThrough, NoElse, Collision).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
