// Model of eslint-plugin-reliability/no-accessor-recursion.
// Written from docs/rules/no-accessor-recursion.md: a getter that reads its own key through `this`, or a
// setter that writes it, calls itself until the stack overflows. A plain write inside a getter and a read
// inside a setter dispatch to the other accessor, so they are not recursion; a compound write does both.
module no_accessor_recursion {
  type Kind = Getter | Setter
  type Host = Class | Object
  type Access = ReadSame | ReadBracket | WriteSame | CompoundSame | ReadOther | WriteOther

  pure def reports(kind: Kind, host: Host, access: Access): bool =
    if (kind == Getter) Set(ReadSame, ReadBracket, CompoundSame).contains(access)
    else Set(WriteSame, CompoundSame).contains(access)

  var kind: Kind
  var host: Host
  var access: Access
  var verdict: bool

  action step = {
    nondet kind0 = Set(Getter, Setter).oneOf()
    nondet host0 = Set(Class, Object).oneOf()
    nondet access0 = Set(ReadSame, ReadBracket, WriteSame, CompoundSame, ReadOther, WriteOther).oneOf()
    all { kind' = kind0, host' = host0, access' = access0, verdict' = reports(kind0, host0, access0) }
  }

  action init = step
}
