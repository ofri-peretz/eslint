// Model of eslint-plugin-maintainability/no-dead-store.
// Written from docs/rules/no-dead-store.md.
module no_dead_store {
  type Shape = Overwritten | NeverRead | Read | Closure | Placeholder | InTry | Module

  pure def reports(s: Shape): bool = Set(Overwritten, NeverRead).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Overwritten, NeverRead, Read, Closure, Placeholder, InTry, Module).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
