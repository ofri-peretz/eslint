// Model of eslint-plugin-reliability/no-async-finally-callback.
// Written from docs/rules/no-async-finally-callback.md: a `.finally(cb)` call is reported when `cb` is an
// async (non-generator) arrow or function expression, or a local async function or const bound to one.
// Not reported: a sync callback, an async generator, a parameter, or a `.then` / `.catch` call.
module no_async_finally_callback {
  type Cb = AsyncArrow | AsyncFnExpr | AsyncGen | SyncArrow | AsyncDecl | SyncDecl | ConstAsync | Param
  type Method = Finally | Then
  type Call = Plain | OptCall

  pure def reports(cb: Cb, method: Method, call: Call): bool =
    method == Finally and Set(AsyncArrow, AsyncFnExpr, AsyncDecl, ConstAsync).contains(cb)

  var cb: Cb
  var method: Method
  var call: Call
  var verdict: bool

  action step = {
    nondet cb0 = Set(AsyncArrow, AsyncFnExpr, AsyncGen, SyncArrow, AsyncDecl, SyncDecl, ConstAsync, Param).oneOf()
    nondet method0 = Set(Finally, Then).oneOf()
    nondet call0 = Set(Plain, OptCall).oneOf()
    all { cb' = cb0, method' = method0, call' = call0, verdict' = reports(cb0, method0, call0) }
  }

  action init = step
}
