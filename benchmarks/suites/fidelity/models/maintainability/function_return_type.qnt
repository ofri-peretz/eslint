// Model of eslint-plugin-maintainability/function-return-type.
// Written from docs/rules/function-return-type.md.
module function_return_type {
  type Shape = Mixed | Same | Nullable | Validator | This

  pure def reports(s: Shape): bool = Set(Mixed).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Mixed, Same, Nullable, Validator, This).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
