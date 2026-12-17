// Model of eslint-plugin-reliability/require-then-return.
// Written from docs/rules/require-then-return.md: the inline function passed as the FIRST argument of `.then()`
// is reported when its block body can finish without `return` or `throw`. Not reported: an expression body, a
// named reference, a second-position callback, `.catch()`, a bare `return;`, `process.exit()`, a loop that never ends.
module require_then_return {
  type Body = Return | Throw | FallsOff | IfNoElse | IfElseBoth | Empty | ExprBody | ProcessExit | InfLoop | BareReturn | NamedRef
  type Method = Then | Catch
  type Pos = First | Second

  pure def reports(body: Body, method: Method, pos: Pos): bool =
    method == Then and pos == First and Set(FallsOff, IfNoElse, Empty).contains(body)

  var body: Body
  var method: Method
  var pos: Pos
  var verdict: bool

  action step = {
    nondet body0 = Set(Return, Throw, FallsOff, IfNoElse, IfElseBoth, Empty, ExprBody, ProcessExit, InfLoop, BareReturn, NamedRef).oneOf()
    nondet method0 = Set(Then, Catch).oneOf()
    nondet pos0 = Set(First, Second).oneOf()
    all { body' = body0, method' = method0, pos' = pos0, verdict' = reports(body0, method0, pos0) }
  }

  action init = step
}
