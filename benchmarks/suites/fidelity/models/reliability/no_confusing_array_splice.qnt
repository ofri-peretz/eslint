// Model of eslint-plugin-reliability/no-confusing-array-splice.
// Written from docs/rules/no-confusing-array-splice.md: `splice` / `toSpliced` with exactly three
// arguments is reported when the delete count is 1, or when it is 0 and the start is -1. Not reported:
// other counts, two or four arguments, a spread, an optional call or member, another method, or a
// receiver proven not to be an array.
module no_confusing_array_splice {
  type Method = Splice | ToSpliced | Slice
  type Start = StartNegOne | StartZero | StartVar
  type Count = CountOne | CountZero | CountTwo | CountVar
  type Arity = Three | Two | Four | WithSpread
  type Recv = ArrVar | ObjLit
  type Call = Plain | OptCall | OptMember

  pure def reports(method: Method, start: Start, count: Count, arity: Arity, recv: Recv, call: Call): bool =
    method != Slice and arity == Three and recv == ArrVar and call == Plain and (count == CountOne or (count == CountZero and start == StartNegOne))

  var method: Method
  var start: Start
  var count: Count
  var arity: Arity
  var recv: Recv
  var call: Call
  var verdict: bool

  action step = {
    nondet method0 = Set(Splice, ToSpliced, Slice).oneOf()
    nondet start0 = Set(StartNegOne, StartZero, StartVar).oneOf()
    nondet count0 = Set(CountOne, CountZero, CountTwo, CountVar).oneOf()
    nondet arity0 = Set(Three, Two, Four, WithSpread).oneOf()
    nondet recv0 = Set(ArrVar, ObjLit).oneOf()
    nondet call0 = Set(Plain, OptCall, OptMember).oneOf()
    all { method' = method0, start' = start0, count' = count0, arity' = arity0, recv' = recv0, call' = call0, verdict' = reports(method0, start0, count0, arity0, recv0, call0) }
  }

  action init = step
}
