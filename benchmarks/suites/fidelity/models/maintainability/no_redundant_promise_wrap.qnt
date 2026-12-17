// Model of eslint-plugin-maintainability/no-redundant-promise-wrap.
// Written from docs/rules/no-redundant-promise-wrap.md: an async function already wraps what it
// returns, so returning Promise.resolve(x) or Promise.reject(e) adds nothing. Reported: either
// call, in either spelling, returned from an async function, method or arrow (block or
// expression body) or from a `.then` handler (function or arrow), also from inside a try, a catch or a finally-only try. Not reported: a
// non-async function, an async generator, a value kept in a variable, a return from a nested
// plain callback, Promise.all, another object's resolve, and Promise.reject returned inside a
// try that has a catch (rewriting it as `throw` would be caught locally).
module no_redundant_promise_wrap {
  type Fn = AsyncFn | AsyncMethod | AsyncArrowBlock | AsyncArrowExpr | ThenFn | ThenArrowExpr | SyncFn | SyncArrowExpr | AsyncGen
  type Method = Resolve | Reject | All | OtherObject
  type Spelling = Dot | Bracket
  type Position = Direct | InTryCatch | InTryFinally | InCatch | AsValue | NestedCallback

  pure def isExprBody(f: Fn): bool = Set(AsyncArrowExpr, ThenArrowExpr, SyncArrowExpr).contains(f)

  // An expression-bodied arrow has only one place to put the call.
  pure def placed(f: Fn, p: Position): Position = if (isExprBody(f)) Direct else p

  pure def reports(f: Fn, m: Method, p: Position): bool =
    Set(AsyncFn, AsyncMethod, AsyncArrowBlock, AsyncArrowExpr, ThenFn, ThenArrowExpr).contains(f)
      and Set(Resolve, Reject).contains(m)
      and Set(Direct, InTryCatch, InTryFinally, InCatch).contains(p)
      and not(m == Reject and p == InTryCatch)

  var fn: Fn
  var method: Method
  var spelling: Spelling
  var position: Position
  var verdict: bool

  action step = {
    nondet f = Set(AsyncFn, AsyncMethod, AsyncArrowBlock, AsyncArrowExpr, ThenFn, ThenArrowExpr, SyncFn, SyncArrowExpr, AsyncGen).oneOf()
    nondet m = Set(Resolve, Reject, All, OtherObject).oneOf()
    nondet s = Set(Dot, Bracket).oneOf()
    nondet p = Set(Direct, InTryCatch, InTryFinally, InCatch, AsValue, NestedCallback).oneOf()
    all {
      fn' = f, method' = m, spelling' = s, position' = placed(f, p),
      verdict' = reports(f, m, placed(f, p)),
    }
  }

  action init = step
}
