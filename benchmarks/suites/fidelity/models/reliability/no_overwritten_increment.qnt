// Model of eslint-plugin-reliability/no-overwritten-increment.
// `x = x++` reads x, increments it, then writes the old value back: the step is
// lost. Reported: a postfix update assigned back to the same identifier or static
// member path (`o['n']` is `o.n`). Not reported: a different target, or a path with
// a call in it (`a().n` names a new object each time).
module no_overwritten_increment {
  type Shape = SameIdInc | SameIdDec | SameMember | ComputedMember | OtherTarget | PlainIncrement | CallRooted

  pure def reports(s: Shape): bool = Set(SameIdInc, SameIdDec, SameMember, ComputedMember).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(SameIdInc, SameIdDec, SameMember, ComputedMember, OtherTarget, PlainIncrement, CallRooted).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
