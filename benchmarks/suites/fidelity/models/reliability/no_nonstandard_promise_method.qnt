// Model of eslint-plugin-reliability/no-nonstandard-promise-method.
// Written from docs/rules/no-nonstandard-promise-method.md: a `Promise.<name>` that is not a standard static
// (all, allSettled, any, race, reject, resolve, try, withResolvers, prototype, name, length) and a
// `Promise.prototype.<name>` that is not then, catch, finally or constructor are reported. Not reported: a dynamic
// computed key, or a member of any object other than the global `Promise`.
module no_nonstandard_promise_method {
  type Target = StaticAll | StaticWithResolvers | StaticName | StaticDone | StaticStringKey | StaticDynamicKey
              | ProtoThen | ProtoFinally | ProtoConstructor | ProtoDone | ProtoDynamicKey | OtherObjectDone

  pure def reports(t: Target): bool = Set(StaticDone, StaticStringKey, ProtoDone).contains(t)

  var target: Target
  var verdict: bool

  action step = {
    nondet t = Set(StaticAll, StaticWithResolvers, StaticName, StaticDone, StaticStringKey, StaticDynamicKey,
                   ProtoThen, ProtoFinally, ProtoConstructor, ProtoDone, ProtoDynamicKey, OtherObjectDone).oneOf()
    all { target' = t, verdict' = reports(t) }
  }

  action init = step
}
