// Model of eslint-plugin-reliability/consistent-new-call.
// A function (or class, import or variable) declared in the file that is
// called both as `f()` and as `new f()` is reported. Not reported: a global
// the language allows either way (`Date`), a member callee (`ns.f`), a name
// with no declaration, a single way of calling, or a second call that
// resolves to a different binding (a parameter shadowing the name).
module consistent_new_call {
  type Callee = Function | Class | Import | Const | Global | Member | Unresolved
  type Use = Plain | New
  type Where = SameScope | NestedFunction | Shadowed

  pure def tracked(c: Callee): bool = Set(Function, Class, Import, Const).contains(c)

  pure def reports(c: Callee, a: Use, b: Use, w: Where): bool =
    tracked(c) and a != b and w != Shadowed

  var callee: Callee
  var first: Use
  var second: Use
  var where: Where
  var verdict: bool

  action step = {
    nondet c = Set(Function, Class, Import, Const, Global, Member, Unresolved).oneOf()
    nondet a = Set(Plain, New).oneOf()
    nondet b = Set(Plain, New).oneOf()
    nondet w = Set(SameScope, NestedFunction, Shadowed).oneOf()
    all { callee' = c, first' = a, second' = b, where' = w, verdict' = reports(c, a, b, w) }
  }

  action init = step
}
