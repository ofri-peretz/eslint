// Model of eslint-plugin-react-features/no-unguarded-mutation-in-updated-hook.
// In a Vue updated hook, a write to a same-file ref / reactive whose value differs
// on each run (++, compound, self-reference, Date.now, Math.random,
// performance.now) loops unless a condition or earlier early exit guards it.
module no_unguarded_mutation_in_updated_hook {
  type Hook = OnUpdated | Options | Defined | OnMounted | OtherOnUpdated
  type Kind = Ref | Reactive | Plain
  type Write = Incr | Compound | SelfRef | Now | Random | Perf | Constant | Itself | FromProp
  type Guard = Open | IfGuard | Early | AndGuard

  pure def reports(hook: Hook, kind: Kind, write: Write, guard: Guard): bool =
    and {
      Set(OnUpdated, Options, Defined).contains(hook),
      kind != Plain,
      Set(Incr, Compound, SelfRef, Now, Random, Perf).contains(write),
      guard == Open,
    }

  var hook: Hook
  var kind: Kind
  var write: Write
  var guard: Guard
  var verdict: bool

  action step = {
    nondet hook0 = Set(OnUpdated, Options, Defined, OnMounted, OtherOnUpdated).oneOf()
    nondet kind0 = Set(Ref, Reactive, Plain).oneOf()
    nondet write0 = Set(Incr, Compound, SelfRef, Now, Random, Perf, Constant, Itself, FromProp).oneOf()
    nondet guard0 = Set(Open, IfGuard, Early, AndGuard).oneOf()
    all { hook' = hook0, kind' = kind0, write' = write0, guard' = guard0, verdict' = reports(hook0, kind0, write0, guard0) }
  }

  action init = step
}
