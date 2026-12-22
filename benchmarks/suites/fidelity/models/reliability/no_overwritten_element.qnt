// Model of eslint-plugin-reliability/no-overwritten-element.
// The same element or key written twice in a row loses the first write. Reported:
// two adjacent writes to one index, one property, or one Map key via set. Not
// reported: different keys, a statement in between, a second value that reads the
// object, a key holding a call, a first value that moves the index, or two different
// values written to a setter that acts on each: `.style.x`, `location.hash`, and canvas
// `fillStyle` when the second value is not a literal.
module no_overwritten_element {
  type Shape = Index | Prop | MapSet | OtherIndex | Between | ReadsBack | CallKey | MovesIndex
    | StyleToggle | HashToggle | CanvasFallback | StyleRepeat | CanvasLiterals

  pure def reports(s: Shape): bool = Set(Index, Prop, MapSet, StyleRepeat, CanvasLiterals).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Index, Prop, MapSet, OtherIndex, Between, ReadsBack, CallKey, MovesIndex,
      StyleToggle, HashToggle, CanvasFallback, StyleRepeat, CanvasLiterals).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
