// Model of eslint-plugin-conventions/consistent-empty-array-spread.
// Written from docs/rules/consistent-empty-array-spread.md: Require the empty fallback of an array spread to match the other branch (`[]` for arrays, `""` for strings).
module consistent_empty_array_spread {
  type Shape = MixedStr | MixedArr | Arrays | Strings | Plain

  pure def reports(s: Shape): bool =
    Set(MixedStr, MixedArr).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(MixedStr, MixedArr, Arrays, Strings, Plain).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
