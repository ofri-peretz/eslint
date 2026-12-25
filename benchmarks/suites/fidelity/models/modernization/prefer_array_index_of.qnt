// Model of eslint-plugin-modernization/prefer-array-index-of.
// Written from docs/rules/prefer-array-index-of.md: Prefer `.indexOf()` over `.findIndex()` with a strict-equality callback.
module prefer_array_index_of {
  type Shape = FindIndexEq | FindIndexEqLeft | FindLastIndexEq | LooseEq | Property | UndefinedValue | IndexOf | SelfCompare

  pure def reports(s: Shape): bool =
    Set(FindIndexEq, FindIndexEqLeft, FindLastIndexEq).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(FindIndexEq, FindIndexEqLeft, FindLastIndexEq, LooseEq, Property, UndefinedValue, IndexOf, SelfCompare).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
