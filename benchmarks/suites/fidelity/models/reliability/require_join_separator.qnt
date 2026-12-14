// Model of eslint-plugin-reliability/require-join-separator.
// Written from docs/rules/require-join-separator.md: `x.join()` with no arguments is reported, and so is
// `Array.prototype.join.call(x)` / `[].join.call(x)` with only the receiver argument. Not reported: an
// optional call, a receiver the source proves is not an array (an object literal or a string literal),
// any separator argument, or a spread argument to `.call`.
module require_join_separator {
  type Form = Direct | ProtoCall | EmptyCall
  type Recv = ArrVar | ArrLit | ObjLit | StrLit
  type Args = NoArgs | Sep | SpreadArg
  type Call = Plain | OptCall

  pure def reports(form: Form, recv: Recv, args: Args, call: Call): bool =
    call == Plain and args == NoArgs and (form != Direct or not(Set(ObjLit, StrLit).contains(recv)))

  var form: Form
  var recv: Recv
  var args: Args
  var call: Call
  var verdict: bool

  action step = {
    nondet form0 = Set(Direct, ProtoCall, EmptyCall).oneOf()
    nondet recv0 = Set(ArrVar, ArrLit, ObjLit, StrLit).oneOf()
    nondet args0 = Set(NoArgs, Sep, SpreadArg).oneOf()
    nondet call0 = Set(Plain, OptCall).oneOf()
    all { form' = form0, recv' = recv0, args' = args0, call' = call0, verdict' = reports(form0, recv0, args0, call0) }
  }

  action init = step
}
