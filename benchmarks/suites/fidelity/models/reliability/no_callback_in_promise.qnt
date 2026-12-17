// Model of eslint-plugin-reliability/no-callback-in-promise.
// Written from docs/rules/no-callback-in-promise.md: a `.then()` / `.catch()` handed a bare `callback`, `cb`, `next`
// or `done`, and a call to one of those names inside a `.then()` / `.catch()` callback, are reported. Not reported:
// `.finally()`, a call outside a chain, a call deferred through setTimeout / nextTick, or any other name.
module no_callback_in_promise {
  type Form = ThenArg | CatchArg | FinallyArg | CallInThen | CallInCatch | CallInFinally | CallOutside | CallInTimeout | CallInNextTick
  type Name = NCb | NCallback | NNext | NDone | NOther

  pure def reports(form: Form, name: Name): bool =
    Set(NCb, NCallback, NNext, NDone).contains(name) and Set(ThenArg, CatchArg, CallInThen, CallInCatch).contains(form)

  var form: Form
  var name: Name
  var verdict: bool

  action step = {
    nondet form0 = Set(ThenArg, CatchArg, FinallyArg, CallInThen, CallInCatch, CallInFinally, CallOutside, CallInTimeout, CallInNextTick).oneOf()
    nondet name0 = Set(NCb, NCallback, NNext, NDone, NOther).oneOf()
    all { form' = form0, name' = name0, verdict' = reports(form0, name0) }
  }

  action init = step
}
