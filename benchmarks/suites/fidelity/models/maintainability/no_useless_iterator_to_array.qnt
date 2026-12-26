// Model of eslint-plugin-maintainability/no-useless-iterator-to-array.
// Written from docs/rules/no-useless-iterator-to-array.md: toArray() where an iterator is already accepted is reported.
module no_useless_iterator_to_array {
  type Shape = SetArg | ForOf | Spread | NoToArray | Variable | Kept

  pure def reports(s: Shape): bool = Set(SetArg, ForOf, Spread).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(SetArg, ForOf, Spread, NoToArray, Variable, Kept).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
