// Model of eslint-plugin-maintainability/no-useless-switch-case.
// Written from docs/rules/no-useless-switch-case.md.
module no_useless_switch_case {
  type Shape = EmptyBeforeDefault | Chain | CallTest | HasBody | NullCase | NoDefault

  pure def reports(s: Shape): bool = Set(EmptyBeforeDefault, Chain, CallTest).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(EmptyBeforeDefault, Chain, CallTest, HasBody, NullCase, NoDefault).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
