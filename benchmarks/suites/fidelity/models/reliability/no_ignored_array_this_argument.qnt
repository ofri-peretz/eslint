// Model of eslint-plugin-reliability/no-ignored-array-this-argument.
// Written from docs/rules/no-ignored-array-this-argument.md: an arrow function has no `this`, so the
// thisArg of an array method is ignored. Reported when the receiver is proven to be an array, the callback
// is an arrow, and a second argument is given. A `function` callback reads thisArg; an unknown receiver
// (an observable) or a Set has other semantics.
module no_ignored_array_this_argument {
  type Recv = Literal | AnnotatedParam | SetParam | Unknown
  type Cb = Arrow | FunctionExpr | ConstArrow
  type ThisArg = WithThis | NoThis
  type Method = MapCall | ReduceCall

  pure def reports(recv: Recv, cb: Cb, withThis: ThisArg, method: Method): bool =
    Set(Literal, AnnotatedParam).contains(recv) and Set(Arrow, ConstArrow).contains(cb) and withThis == WithThis and method == MapCall

  var recv: Recv
  var cb: Cb
  var withThis: ThisArg
  var method: Method
  var verdict: bool

  action step = {
    nondet recv0 = Set(Literal, AnnotatedParam, SetParam, Unknown).oneOf()
    nondet cb0 = Set(Arrow, FunctionExpr, ConstArrow).oneOf()
    nondet with0 = Set(WithThis, NoThis).oneOf()
    nondet method0 = Set(MapCall, ReduceCall).oneOf()
    all { recv' = recv0, cb' = cb0, withThis' = with0, method' = method0, verdict' = reports(recv0, cb0, with0, method0) }
  }

  action init = step
}
