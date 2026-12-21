// Model of eslint-plugin-modernization/prefer-math-trunc.
// Written from docs/rules/prefer-math-trunc.md: Prefer `Math.trunc()` over bitwise tricks that truncate a number.
module prefer_math_trunc {
  type Shape = Or | ShiftR | ShiftL | Xor | Tilde2 | Trunc | OrOne | UShift | Tilde1 | Left0

  pure def reports(s: Shape): bool =
    Set(Or, ShiftR, ShiftL, Xor, Tilde2).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Or, ShiftR, ShiftL, Xor, Tilde2, Trunc, OrOne, UShift, Tilde1, Left0).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
