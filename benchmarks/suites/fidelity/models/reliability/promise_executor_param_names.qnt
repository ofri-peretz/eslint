// Model of eslint-plugin-reliability/promise-executor-param-names.
// Written from docs/rules/promise-executor-param-names.md: for an inline executor of `new Promise(...)`, a plain
// first parameter must be `resolve` or `_resolve`, and a plain second parameter `reject` or `_reject`; anything
// else is reported. Not reported: a destructured parameter, a missing parameter, or an executor passed by reference.
module promise_executor_param_names {
  type First = Resolve | UnderResolve | WrongFirst | DestructuredFirst
  type Second = Reject | UnderReject | WrongSecond | DestructuredSecond | NoSecond
  type Form = Arrow | FnExpr | ByRef

  pure def reports(f: First, s: Second, form: Form): bool =
    form != ByRef and (f == WrongFirst or s == WrongSecond)

  var first: First
  var second: Second
  var form: Form
  var verdict: bool

  action step = {
    nondet f = Set(Resolve, UnderResolve, WrongFirst, DestructuredFirst).oneOf()
    nondet s = Set(Reject, UnderReject, WrongSecond, DestructuredSecond, NoSecond).oneOf()
    nondet fm = Set(Arrow, FnExpr, ByRef).oneOf()
    all { first' = f, second' = s, form' = fm, verdict' = reports(f, s, fm) }
  }

  action init = step
}
