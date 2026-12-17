// Model of eslint-plugin-reliability/prefer-await-to-callbacks.
// Written from docs/rules/prefer-await-to-callbacks.md: a function whose last parameter is `callback` / `cb`, a
// call to `callback` / `cb`, and an inline function passed last whose first parameter is `err` / `error` are
// reported. Not reported: `.on` / `.once` listeners, promise handlers, array iteration helpers, a call already
// under `await`, a last-argument function without an `err` parameter.
module prefer_await_to_callbacks {
  type Shape = FnCbParam | FnCallbackParam | CallCb | ErrLastArg | ErrorLastArg | OnListener | OnceListener | CatchHandler | MapIter | AwaitedCall | NonErrLast | PlainFn

  pure def reports(shape: Shape): bool =
    Set(FnCbParam, FnCallbackParam, CallCb, ErrLastArg, ErrorLastArg).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet shape0 = Set(FnCbParam, FnCallbackParam, CallCb, ErrLastArg, ErrorLastArg, OnListener, OnceListener, CatchHandler, MapIter, AwaitedCall, NonErrLast, PlainFn).oneOf()
    all { shape' = shape0, verdict' = reports(shape0) }
  }

  action init = step
}
