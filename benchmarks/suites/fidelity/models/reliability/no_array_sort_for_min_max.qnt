// Model of eslint-plugin-reliability/no-array-sort-for-min-max.
// Sorting numbers only to read one end is an O(n log n) min/max.
module no_array_sort_for_min_max {
  type Input = First | Bracket | AtLast | Middle | Strings | Reused

  pure def reports(i: Input): bool = Set(First, Bracket, AtLast).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(First, Bracket, AtLast, Middle, Strings, Reused).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
