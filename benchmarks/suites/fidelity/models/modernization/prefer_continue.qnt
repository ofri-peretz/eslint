// Model of eslint-plugin-modernization/prefer-continue.
// Written from docs/rules/prefer-continue.md: Prefer an early `continue` over ending a loop body with a large `if` statement.
module prefer_continue {
  type Shape = ForOfBigIf | WhileBigIf | OneStatement | HasElse | EndsInBreak | IfNotLast

  pure def reports(s: Shape): bool =
    Set(ForOfBigIf, WhileBigIf).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ForOfBigIf, WhileBigIf, OneStatement, HasElse, EndsInBreak, IfNotLast).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
