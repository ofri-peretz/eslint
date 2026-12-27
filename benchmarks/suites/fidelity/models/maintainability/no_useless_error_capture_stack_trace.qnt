// Model of eslint-plugin-maintainability/no-useless-error-capture-stack-trace.
// Written from docs/rules/no-useless-error-capture-stack-trace.md: capturing the stack in a built-in error subclass constructor is reported.
module no_useless_error_capture_stack_trace {
  type Shape = NewTarget | NoCall | NotError | InMethod | OwnName | OtherObject

  pure def reports(s: Shape): bool = Set(NewTarget).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(NewTarget, NoCall, NotError, InMethod, OwnName, OtherObject).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
