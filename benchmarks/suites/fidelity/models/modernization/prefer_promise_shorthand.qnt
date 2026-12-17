// Model of eslint-plugin-modernization/prefer-promise-shorthand.
// Written from docs/rules/prefer-promise-shorthand.md: Prefer `Promise.resolve()` / `Promise.reject()` over a `new Promise` that only settles once.
module prefer_promise_shorthand {
  type Shape = Resolve | Reject | Fn | Passed | Work | Async | Shorthand

  pure def reports(s: Shape): bool =
    Set(Resolve, Reject, Fn).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Resolve, Reject, Fn, Passed, Work, Async, Shorthand).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
