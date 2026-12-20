// Model of eslint-plugin-maintainability/no-nested-assignment.
// Written from docs/rules/no-nested-assignment.md: an assignment inside another expression is reported, except in the idioms the docs list.
module no_nested_assignment {
  type Shape = Statement | Chained | WhileRead | IfTest | CallArgument | Return

  pure def reports(s: Shape): bool = Set(IfTest, CallArgument, Return).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Statement, Chained, WhileRead, IfTest, CallArgument, Return).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
