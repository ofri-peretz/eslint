// Model of eslint-plugin-reliability/no-promise-in-callback.
// Written from docs/rules/no-promise-in-callback.md: a promise chain or a `Promise.*` static started inside a
// Node-style callback (first parameter `err` or `error`) is reported, unless it is returned. Not reported: a
// function without that parameter, a `.then()` / `.catch()` handler, or a plain call that happens to return a promise.
module no_promise_in_callback {
  type Host = ErrFn | ErrorArrow | NoErr | ThenHandler
  type Inside = Chain | Static | PlainCall
  type Returned = Ret | NotRet

  pure def reports(host: Host, inside: Inside, returned: Returned): bool =
    Set(ErrFn, ErrorArrow).contains(host) and Set(Chain, Static).contains(inside) and returned == NotRet

  var host: Host
  var inside: Inside
  var returned: Returned
  var verdict: bool

  action step = {
    nondet host0 = Set(ErrFn, ErrorArrow, NoErr, ThenHandler).oneOf()
    nondet inside0 = Set(Chain, Static, PlainCall).oneOf()
    nondet returned0 = Set(Ret, NotRet).oneOf()
    all { host' = host0, inside' = inside0, returned' = returned0, verdict' = reports(host0, inside0, returned0) }
  }

  action init = step
}
