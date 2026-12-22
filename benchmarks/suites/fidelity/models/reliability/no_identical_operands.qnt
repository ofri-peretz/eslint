// Model of eslint-plugin-reliability/no-identical-operands.
// An operator whose two sides are the same pure expression always gives the same
// answer (`a.x === a.x` is true, `a - a` is 0), so the line almost always meant a
// different operand. Reported: a comparison, `-`, `/`, `%`, `^`, `&`, `|`,
// `instanceof` or `in` with identical pure sides, and a logical chain that repeats
// an operand. Not reported: `x !== x` (and `+x !== +x`, the NaN tests), sides with a call (each call
// may return something new), `+` (string doubling is legitimate), different sides.
module no_identical_operands {
  type Shape = SameMemberEq | DifferentMemberEq | NanTest | CallSides | SameLogical | SameMinus | SamePlus |
    ConvertedNanTest | ConvertedMemberEq
  type Host = IfTest | Returned

  pure def reports(s: Shape): bool = Set(SameMemberEq, SameLogical, SameMinus, ConvertedMemberEq).contains(s)

  var shape: Shape
  var host: Host
  var verdict: bool

  action step = {
    nondet s = Set(SameMemberEq, DifferentMemberEq, NanTest, CallSides, SameLogical, SameMinus, SamePlus,
      ConvertedNanTest, ConvertedMemberEq).oneOf()
    nondet h = Set(IfTest, Returned).oneOf()
    all { shape' = s, host' = h, verdict' = reports(s) }
  }

  action init = step
}
