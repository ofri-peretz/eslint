// Model of eslint-plugin-reliability/no-confusing-array-with.
// Written from docs/rules/no-confusing-array-with.md: `a.with(i, v)` is reported when `i` is a negative
// numeric literal other than -0, or `a.length` on the same array. Not reported: other indexes, another
// array's length, an optional call or member, or a receiver proven not to be an array.
module no_confusing_array_with {
  type Index = NegOne | NegZero | Zero | SameLen | OtherLen | SameLenMinus | Var
  type Recv = ArrVar | ObjLit
  type Call = Plain | OptCall | OptMember

  pure def reports(index: Index, recv: Recv, call: Call): bool =
    call == Plain and recv == ArrVar and Set(NegOne, SameLen).contains(index)

  var index: Index
  var recv: Recv
  var call: Call
  var verdict: bool

  action step = {
    nondet index0 = Set(NegOne, NegZero, Zero, SameLen, OtherLen, SameLenMinus, Var).oneOf()
    nondet recv0 = Set(ArrVar, ObjLit).oneOf()
    nondet call0 = Set(Plain, OptCall, OptMember).oneOf()
    all { index' = index0, recv' = recv0, call' = call0, verdict' = reports(index0, recv0, call0) }
  }

  action init = step
}
