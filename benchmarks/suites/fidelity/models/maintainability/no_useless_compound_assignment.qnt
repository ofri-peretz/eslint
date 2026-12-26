// Model of eslint-plugin-maintainability/no-useless-compound-assignment.
// Written from docs/rules/no-useless-compound-assignment.md: adding zero or multiplying by one to a proven number is reported.
module no_useless_compound_assignment {
  type Shape = PlusZero | TimesOne | RealStep | PlusOne | StringValue | Parameter

  pure def reports(s: Shape): bool = Set(PlusZero, TimesOne).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(PlusZero, TimesOne, RealStep, PlusOne, StringValue, Parameter).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
