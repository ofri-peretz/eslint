// Model of eslint-plugin-modernization/prefer-array-iterable-methods.
// Written from docs/rules/prefer-array-iterable-methods.md: Prefer iterating an array directly, or through `.keys()`, over `.entries()` when one binding is unused.
module prefer_array_iterable_methods {
  type Shape = IndexUnused | ValueUnused | BothUsed | NeitherUsed | MapEntries | UnknownReceiver | Direct

  pure def reports(s: Shape): bool =
    Set(IndexUnused, ValueUnused).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(IndexUnused, ValueUnused, BothUsed, NeitherUsed, MapEntries, UnknownReceiver, Direct).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
