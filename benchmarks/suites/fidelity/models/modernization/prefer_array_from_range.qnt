// Model of eslint-plugin-modernization/prefer-array-from-range.
// Written from docs/rules/prefer-array-from-range.md: Prefer `Array.from({ length })` over spreading `Array(n).keys()` to build a range.
module prefer_array_from_range {
  type Shape = SpreadKeysLiteral | SpreadKeysNew | SpreadKeysLength | FromKeys | UnknownLength | NegativeLength | Entries | FromLength

  pure def reports(s: Shape): bool =
    Set(SpreadKeysLiteral, SpreadKeysNew, SpreadKeysLength, FromKeys).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(SpreadKeysLiteral, SpreadKeysNew, SpreadKeysLength, FromKeys, UnknownLength, NegativeLength, Entries, FromLength).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
