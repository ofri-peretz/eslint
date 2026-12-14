// Model of eslint-plugin-reliability/no-impossible-length-comparison.
// Written from docs/rules/no-impossible-length-comparison.md: `.length` and `.size` are never
// negative, so some comparisons with a number are fixed. Reported: `x.length` or `x.size`
// compared with a static number (a literal or a `const` bound to one, either side possibly
// wrapped in a TypeScript assertion) so that the result is always true or always false, with
// the operator read from the length's side. Not reported: `this.size`, optional chains
// (bare or parenthesised), an object-literal binding, other properties, a `.width` check on
// the same object beside it, or a comparison whose result depends on the length.
module no_impossible_length_comparison {
  type Op = Lt | Le | Gt | Ge | Eq | Ne
  type Value = Neg | Zero | Pos
  type Side = LenLeft | LenRight
  type Target = Length | Size | ThisSize | OptionalLength | ParenOptional | ObjectLiteral | Count
  type Form = Literal | ConstName | Asserted
  type Guard = Bare | WidthBeside

  pure def flip(o: Op): Op =
    if (o == Lt) Gt else if (o == Gt) Lt else if (o == Le) Ge else if (o == Ge) Le else o

  pure def fixed(o: Op, v: Value): bool =
    (o == Lt and v != Pos) or (o == Ge and v != Pos) or
    (Set(Le, Gt, Eq, Ne).contains(o) and v == Neg)

  pure def reports(o: Op, v: Value, s: Side, t: Target, g: Guard): bool =
    Set(Length, Size).contains(t) and g == Bare and
      fixed(if (s == LenLeft) o else flip(o), v)

  var op: Op
  var value: Value
  var side: Side
  var target: Target
  var form: Form
  var guard: Guard
  var verdict: bool

  action step = {
    nondet o = Set(Lt, Le, Gt, Ge, Eq, Ne).oneOf()
    nondet v = Set(Neg, Zero, Pos).oneOf()
    nondet s = Set(LenLeft, LenRight).oneOf()
    nondet t = Set(Length, Size, ThisSize, OptionalLength, ParenOptional, ObjectLiteral, Count).oneOf()
    nondet f = Set(Literal, ConstName, Asserted).oneOf()
    nondet g = Set(Bare, WidthBeside).oneOf()
    all {
      op' = o, value' = v, side' = s, target' = t, form' = f, guard' = g,
      verdict' = reports(o, v, s, t, g),
    }
  }

  action init = step
}
