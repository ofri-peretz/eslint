// Model of eslint-plugin-maintainability/no-useless-delete-check.
// Written from docs/rules/no-useless-delete-check.md: an existence check that only guards a delete is reported.
module no_useless_delete_check {
  type Shape = MapHas | InObject | Plain | Else | OtherKey | Parameter

  pure def reports(s: Shape): bool = Set(MapHas, InObject).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(MapHas, InObject, Plain, Else, OtherKey, Parameter).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
