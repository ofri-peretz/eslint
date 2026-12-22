// Model of eslint-plugin-reliability/no-always-zero-arithmetic.
// Written from docs/rules/no-always-zero-arithmetic.md: `x * 0`, `x & 0` and `0 / x` are
// always zero. Reported: `*` or `&` with a literal 0 on either side, `/` with 0 on the left.
// Not reported: `x / 0`, `+`, `|`, or no zero operand. `0 * y` beside `1 * y` is the first
// row of a written-out series and is not reported either.
module no_always_zero_arithmetic {
  type Op = Mul | BitAnd | Div | Add | BitOr
  type Zero = ZeroLeft | ZeroRight | NoZero

  pure def reports(o: Op, z: Zero, series: bool): bool =
    ((Set(Mul, BitAnd).contains(o) and z != NoZero) or (o == Div and z == ZeroLeft))
      and not(o == Mul and z == ZeroLeft and series)

  var op: Op
  var zero: Zero
  var series: bool
  var verdict: bool

  action step = {
    nondet o = Set(Mul, BitAnd, Div, Add, BitOr).oneOf()
    nondet z = Set(ZeroLeft, ZeroRight, NoZero).oneOf()
    nondet s = Set(true, false).oneOf()
    all { op' = o, zero' = z, series' = s, verdict' = reports(o, z, s) }
  }

  action init = step
}
