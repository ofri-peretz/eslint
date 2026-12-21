// Model of eslint-plugin-modernization/prefer-aggregate-error.
// Written from docs/rules/prefer-aggregate-error.md: Prefer `AggregateError` when throwing a collected array of errors.
module prefer_aggregate_error {
  type Shape = Gt | Neq | Bare | Untyped | Strings | Already | EmptyCheck | Else | Extra

  pure def reports(s: Shape): bool =
    Set(Gt, Neq, Bare).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Gt, Neq, Bare, Untyped, Strings, Already, EmptyCheck, Else, Extra).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
