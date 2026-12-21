// Model of eslint-plugin-modernization/prefer-string-slice.
// Written from docs/rules/prefer-string-slice.md: Prefer `slice()` over the deprecated `substr()` and the inconsistent `substring()`.
module prefer_string_slice {
  type Shape = Substr | Substring | SubstrLen | Slice | Computed | Bare | SubstringVar

  pure def reports(s: Shape): bool =
    Set(Substr, Substring, SubstrLen, SubstringVar).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Substr, Substring, SubstrLen, Slice, Computed, Bare, SubstringVar).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
