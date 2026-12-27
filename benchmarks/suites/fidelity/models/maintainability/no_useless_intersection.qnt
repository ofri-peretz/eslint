// Model of eslint-plugin-maintainability/no-useless-intersection.
// Written from docs/rules/no-useless-intersection.md.
module no_useless_intersection {
  type Shape = Any | Never | Null | Real | Generic | Union

  pure def reports(s: Shape): bool = Set(Any, Never, Null).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Any, Never, Null, Real, Generic, Union).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
