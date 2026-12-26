// Model of eslint-plugin-modernization/prefer-array-slice.
// Written from docs/rules/prefer-array-slice.md: Prefer `.slice()` over `.splice()` when only reading from the returned array.
module prefer_array_slice {
  type Shape = SpliceIndex | SpliceAt | SpliceTwoArgs | SliceIndex | SpliceStored | SpliceWrite | SpliceLength

  pure def reports(s: Shape): bool =
    Set(SpliceIndex, SpliceAt).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(SpliceIndex, SpliceAt, SpliceTwoArgs, SliceIndex, SpliceStored, SpliceWrite, SpliceLength).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
