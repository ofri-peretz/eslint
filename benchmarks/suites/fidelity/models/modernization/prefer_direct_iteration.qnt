// Model of eslint-plugin-modernization/prefer-direct-iteration.
// Written from docs/rules/prefer-direct-iteration.md: Prefer iterating a collection directly over calling the method that is already its default iterator.
module prefer_direct_iteration {
  type Shape = SetValues | MapEntries | ArrayValues | MapValues | ArrayKeys | Direct

  pure def reports(s: Shape): bool =
    Set(SetValues, MapEntries, ArrayValues).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(SetValues, MapEntries, ArrayValues, MapValues, ArrayKeys, Direct).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
