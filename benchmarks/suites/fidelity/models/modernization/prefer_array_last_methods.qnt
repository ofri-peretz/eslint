// Model of eslint-plugin-modernization/prefer-array-last-methods.
// Written from docs/rules/prefer-array-last-methods.md: Prefer `.findLast()` and `.reduceRight()` over reversing an array first.
module prefer_array_last_methods {
  type Shape = ToReversedFind | ToReversedReduce | ReverseLiteralFind | ReverseSliceFind | ReverseNamedFind | ToReversedFindIndex | ToReversedFilter | FindLast

  pure def reports(s: Shape): bool =
    Set(ToReversedFind, ToReversedReduce, ReverseLiteralFind, ReverseSliceFind).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ToReversedFind, ToReversedReduce, ReverseLiteralFind, ReverseSliceFind, ReverseNamedFind, ToReversedFindIndex, ToReversedFilter, FindLast).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
