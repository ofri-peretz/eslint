// Model of eslint-plugin-maintainability/no-useless-coercion.
// Written from docs/rules/no-useless-coercion.md: a conversion of a value already of that type is reported.
module no_useless_coercion {
  type Shape = StringLiteral | NumberPlus | BooleanCompare | Template | IfTest | StringVariable | NumberMinus | CastValue | NewString

  pure def reports(s: Shape): bool = Set(StringLiteral, NumberPlus, BooleanCompare, Template, IfTest).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(StringLiteral, NumberPlus, BooleanCompare, Template, IfTest, StringVariable, NumberMinus, CastValue, NewString).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
