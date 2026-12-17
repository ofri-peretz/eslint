// Model of eslint-plugin-reliability/prefer-await-to-then.
// Written from docs/rules/prefer-await-to-then.md: a `.then()`, `.catch()` or `.finally()` call inside a function
// is reported. Not reported: module top level, a call under `await`, a class constructor, a Cypress `cy` chain,
// or any other method.
module prefer_await_to_then {
  type Method = MThen | MCatch | MFinally | MOther
  type Ctx = InFunction | TopLevel | InAwait | InConstructor | CyChain

  pure def reports(method: Method, ctx: Ctx): bool =
    method != MOther and ctx == InFunction

  var method: Method
  var ctx: Ctx
  var verdict: bool

  action step = {
    nondet method0 = Set(MThen, MCatch, MFinally, MOther).oneOf()
    nondet ctx0 = Set(InFunction, TopLevel, InAwait, InConstructor, CyChain).oneOf()
    all { method' = method0, ctx' = ctx0, verdict' = reports(method0, ctx0) }
  }

  action init = step
}
