// Model of eslint-plugin-reliability/no-array-push-result.
// Written from docs/rules/no-array-push-result.md: a `push` / `unshift` call with arguments whose result is
// used (returned, assigned, passed) is reported. Not reported: a statement or `void` use, a result whose
// member is read, a call with no arguments, a receiver proven not to be an array, and `push` on a
// stream/router/this path unless the receiver is proven to be an array.
module no_array_push_result {
  type Method = Push | Unshift | Concat
  type Use = Returned | Assigned | Statement | Voided | Chained
  type Recv = ArrVar | ArrConst | ObjLit | NewSet | Router | This
  type Args = OneArg | NoArgs

  pure def reports(method: Method, use: Use, recv: Recv, args: Args): bool =
    method != Concat and args == OneArg and Set(Returned, Assigned).contains(use) and not(Set(ObjLit, NewSet).contains(recv)) and not(method == Push and Set(Router, This).contains(recv))

  var method: Method
  var use: Use
  var recv: Recv
  var args: Args
  var verdict: bool

  action step = {
    nondet method0 = Set(Push, Unshift, Concat).oneOf()
    nondet use0 = Set(Returned, Assigned, Statement, Voided, Chained).oneOf()
    nondet recv0 = Set(ArrVar, ArrConst, ObjLit, NewSet, Router, This).oneOf()
    nondet args0 = Set(OneArg, NoArgs).oneOf()
    all { method' = method0, use' = use0, recv' = recv0, args' = args0, verdict' = reports(method0, use0, recv0, args0) }
  }

  action init = step
}
