// Model of eslint-plugin-reliability/no-transposed-assignment-operator.
// `x =+ y` parses as `x = +y`: the value is replaced, not updated. Reported: an `=`
// with whitespace before it and a unary `+`, `-` or `!` glued after it. Not
// reported: `x = +y` (the space says it is meant), `x += y`, and `x=-1` with no
// spaces at all (minified or deliberate).
module no_transposed_assignment_operator {
  type Shape = PlusGlued | MinusGlued | BangGlued | SpacedUnary | Compound | NoSpaces
  type Host = Assign | Init

  pure def reports(s: Shape): bool = Set(PlusGlued, MinusGlued, BangGlued).contains(s)

  var shape: Shape
  var host: Host
  var verdict: bool

  action step = {
    nondet s = Set(PlusGlued, MinusGlued, BangGlued, SpacedUnary, Compound, NoSpaces).oneOf()
    nondet h = Set(Assign, Init).oneOf()
    all { shape' = s, host' = h, verdict' = reports(s) }
  }

  action init = step
}
