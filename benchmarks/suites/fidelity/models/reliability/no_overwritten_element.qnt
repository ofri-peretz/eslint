// Model of eslint-plugin-reliability/no-overwritten-element.
// The same element or key written twice in a row loses the first write. Reported:
// two adjacent writes to one index, one property, or one Map key via set. Not
// reported: different keys, a statement in between, a second value that reads the
// object, a key holding a call, a first value that moves the index.
module no_overwritten_element {
  type Shape = Index | Prop | MapSet | OtherIndex | Between | ReadsBack | CallKey | MovesIndex

  pure def reports(s: Shape): bool = Set(Index, Prop, MapSet).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Index, Prop, MapSet, OtherIndex, Between, ReadsBack, CallKey, MovesIndex).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
