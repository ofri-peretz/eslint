// Model of eslint-plugin-modernization/prefer-array-flat.
// Written from docs/rules/prefer-array-flat.md: Prefer `.flat()` over flattening one level by hand.
module prefer_array_flat {
  type Shape = FlatMapIdentity | ReduceConcat | ConcatSpread | FlatMapTransform | ReduceInit | Flat | ConcatNonEmpty | FlatMapIndex

  pure def reports(s: Shape): bool =
    Set(FlatMapIdentity, ReduceConcat, ConcatSpread, FlatMapIndex).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(FlatMapIdentity, ReduceConcat, ConcatSpread, FlatMapTransform, ReduceInit, Flat, ConcatNonEmpty, FlatMapIndex).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
