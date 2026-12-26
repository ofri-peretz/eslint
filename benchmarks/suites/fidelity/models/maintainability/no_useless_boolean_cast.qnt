// Model of eslint-plugin-maintainability/no-useless-boolean-cast.
// Written from docs/rules/no-useless-boolean-cast.md: a cast that is the whole result of a predicate callback is reported.
module no_useless_boolean_cast {
  type Shape = DoubleBang | BooleanCall | Return | Plain | BareWrapper | PartOfResult | DeclaredType | UnknownReceiver

  pure def reports(s: Shape): bool = Set(DoubleBang, BooleanCall, Return).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(DoubleBang, BooleanCall, Return, Plain, BareWrapper, PartOfResult, DeclaredType, UnknownReceiver).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
