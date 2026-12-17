// Model of eslint-plugin-reliability/no-new-promise-static.
// Written from docs/rules/no-new-promise-static.md: `new Promise.<static>(...)` is reported for the Promise statics
// (all, allSettled, any, race, reject, resolve, try, withResolvers). Not reported: the same call without `new`,
// `new Promise(executor)`, a member that is not a static (`new Promise.Foo()`), or an object other than `Promise`.
module no_new_promise_static {
  type Callee = PResolve | PReject | PAll | PRace | PAny | PAllSettled | PTry | PWithResolvers | PFoo | OtherResolve | PlainPromise
  type Newness = New | Plain

  pure def reports(c: Callee, n: Newness): bool =
    n == New and Set(PResolve, PReject, PAll, PRace, PAny, PAllSettled, PTry, PWithResolvers).contains(c)

  var callee: Callee
  var newness: Newness
  var verdict: bool

  action step = {
    nondet c = Set(PResolve, PReject, PAll, PRace, PAny, PAllSettled, PTry, PWithResolvers, PFoo, OtherResolve, PlainPromise).oneOf()
    nondet n = Set(New, Plain).oneOf()
    all { callee' = c, newness' = n, verdict' = reports(c, n) }
  }

  action init = step
}
