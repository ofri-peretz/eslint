// Model of eslint-plugin-reliability/no-double-promise-settle.
// Written from docs/rules/no-double-promise-settle.md: in an inline `new Promise((resolve, reject) => ...)`
// executor, calling a resolver after another resolver call on a path that falls through is reported
// (the second call is a silent no-op). Not reported: only one call, calls in exclusive branches, an
// earlier return or throw, a resolver that is reassigned (the other still counts), or an executor passed by reference.
module no_double_promise_settle {
  type Call = Resolve | Reject
  type Second = Resolve2 | Reject2 | Other
  type Layout = Seq | ReturnBetween | IfThenFirst | IfElse | GuardReturn | ThrowBetween
  type Executor = Inline | ByReference | InlineReassigned

  // A reassigned `resolve` is no longer a resolver: only `reject` calls still count.
  pure def reports(first: Call, second: Second, l: Layout, e: Executor): bool =
    Set(Seq, IfThenFirst).contains(l) and second != Other and
    (e == Inline or (e == InlineReassigned and first == Reject and second == Reject2))

  var first: Call
  var second: Second
  var layout: Layout
  var executor: Executor
  var verdict: bool

  action step = {
    nondet a = Set(Resolve, Reject).oneOf()
    nondet b = Set(Resolve2, Reject2, Other).oneOf()
    nondet l = Set(Seq, ReturnBetween, IfThenFirst, IfElse, GuardReturn, ThrowBetween).oneOf()
    nondet e = Set(Inline, ByReference, InlineReassigned).oneOf()
    all { first' = a, second' = b, layout' = l, executor' = e, verdict' = reports(a, b, l, e) }
  }

  action init = step
}
