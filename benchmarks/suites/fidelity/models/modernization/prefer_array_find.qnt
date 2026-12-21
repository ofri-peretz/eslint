// Model of eslint-plugin-modernization/prefer-array-find.
// Written from docs/rules/prefer-array-find.md: Prefer `.find(…)` over the first element of `.filter(…)`.
module prefer_array_find {
  type Shape = Index0 | Shift | At0 | Destructure | Destructure2 | Second | Last | Whole | Find | TwoArgs

  pure def reports(s: Shape): bool =
    Set(Index0, Shift, At0, Destructure).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Index0, Shift, At0, Destructure, Destructure2, Second, Last, Whole, Find, TwoArgs).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
