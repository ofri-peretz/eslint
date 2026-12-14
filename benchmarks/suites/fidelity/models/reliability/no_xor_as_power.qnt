// Model of eslint-plugin-reliability/no-xor-as-power.
// Written from docs/rules/no-xor-as-power.md: `^` is XOR, so `2 ^ 8` between two plain
// decimal integers was meant as `**`. Reported: `^` with a decimal integer literal on both
// sides. Not reported: hex literals, variables, fractions, or any other operator.
module no_xor_as_power {
  type Operand = DecInt | Hex | Ident | Fraction
  type Op = Xor | Pow | BitOr

  pure def reports(o: Op, l: Operand, r: Operand): bool =
    o == Xor and l == DecInt and r == DecInt

  var op: Op
  var left: Operand
  var right: Operand
  var verdict: bool

  action step = {
    nondet o = Set(Xor, Pow, BitOr).oneOf()
    nondet l = Set(DecInt, Hex, Ident, Fraction).oneOf()
    nondet r = Set(DecInt, Hex, Ident, Fraction).oneOf()
    all { op' = o, left' = l, right' = r, verdict' = reports(o, l, r) }
  }

  action init = step
}
