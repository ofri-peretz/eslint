// Model of eslint-plugin-maintainability/no-unnecessary-parameters.
// Written from docs/rules/no-unnecessary-parameters.md: a parameter that every call passes the same literal is reported.
module no_unnecessary_parameters {
  type Shape = SameString | SameNumber | Different | Exported | PassedAsValue | Negative

  pure def reports(s: Shape): bool = Set(SameString, SameNumber).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(SameString, SameNumber, Different, Exported, PassedAsValue, Negative).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
