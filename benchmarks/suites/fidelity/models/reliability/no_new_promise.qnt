// Model of eslint-plugin-reliability/no-new-promise.
// Written from docs/rules/no-new-promise.md: every `new Promise(...)` of the global `Promise` is reported,
// whatever its argument. Not reported: a Promise static call (`Promise.resolve()`), or a constructor that is not
// the global `Promise` (`new Horse()`, `new ns.Promise()`).
module no_new_promise {
  type Form = NewInline | NewByRef | NewNoArgs | NewOther | NewNamespaced | StaticCall

  pure def reports(f: Form): bool = Set(NewInline, NewByRef, NewNoArgs).contains(f)

  var form: Form
  var verdict: bool

  action step = {
    nondet f = Set(NewInline, NewByRef, NewNoArgs, NewOther, NewNamespaced, StaticCall).oneOf()
    all { form' = f, verdict' = reports(f) }
  }

  action init = step
}
