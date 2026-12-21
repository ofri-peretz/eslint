// Model of eslint-plugin-modernization/no-new-array.
// Written from docs/rules/no-new-array.md: Disallow `new Array(x)` with a single argument.
module no_new_array {
  type Shape = Num | Ident | Str | Empty | Two | Spread | NoNew | Literal

  pure def reports(s: Shape): bool =
    Set(Num, Ident, Str).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Num, Ident, Str, Empty, Two, Spread, NoNew, Literal).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
