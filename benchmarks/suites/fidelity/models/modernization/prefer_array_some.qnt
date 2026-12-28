// Model of eslint-plugin-modernization/prefer-array-some.
// Written from docs/rules/prefer-array-some.md: Prefer `.some()` over `.filter().length`, `.findIndex() !== -1` and `.find() !== undefined` when checking that an element exists.
module prefer_array_some {
  type Shape = FilterLenGtZero | FilterLenEqZero | FindIndexNotMinusOne | FindNotUndefined | FilterLenTruthy | FindTruthy | FilterLenGtTwo | FindIndexValue | Some

  pure def reports(s: Shape): bool =
    Set(FilterLenGtZero, FilterLenEqZero, FindIndexNotMinusOne, FindNotUndefined, FilterLenTruthy).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(FilterLenGtZero, FilterLenEqZero, FindIndexNotMinusOne, FindNotUndefined, FilterLenTruthy, FindTruthy, FilterLenGtTwo, FindIndexValue, Some).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
