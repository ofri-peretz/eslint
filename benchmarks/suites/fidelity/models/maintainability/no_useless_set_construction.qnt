// Model of eslint-plugin-maintainability/no-useless-set-construction.
// Written from docs/rules/no-useless-set-construction.md.
module no_useless_set_construction {
  type Shape = WrapResult | WrapArg | WrapReceiver | Unknown | Plain | Shadowed

  pure def reports(s: Shape): bool = Set(WrapResult, WrapArg).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(WrapResult, WrapArg, WrapReceiver, Unknown, Plain, Shadowed).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
