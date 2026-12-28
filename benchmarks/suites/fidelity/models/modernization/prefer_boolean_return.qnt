// Model of eslint-plugin-modernization/prefer-boolean-return.
// Written from docs/rules/prefer-boolean-return.md: Prefer returning a boolean expression directly over an `if` statement that returns `true` and `false`.
module prefer_boolean_return {
  type Shape = IfElseTrueFalse | IfReturnFallthrough | FalseTrue | SameBoth | ExtraStatement | NonBoolean | FlatSiblingIf

  pure def reports(s: Shape): bool =
    Set(IfElseTrueFalse, IfReturnFallthrough, FalseTrue).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(IfElseTrueFalse, IfReturnFallthrough, FalseTrue, SameBoth, ExtraStatement, NonBoolean, FlatSiblingIf).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
