// Model of eslint-plugin-reliability/require-to-fixed-digits.
// Written from docs/rules/require-to-fixed-digits.md: `x.toFixed()` with no arguments is reported,
// unless the call is optional (`x.toFixed?.()`) or the receiver is a `new` expression (a decimal
// library's own `toFixed`). Any argument, and any other method name, is not reported.
module require_to_fixed_digits {
  type Recv = NumVar | ParenLit | NewBig | CallRes
  type Args = NoArgs | Digits | Spread
  type Call = Plain | OptCall | OptMember
  type Method = ToFixed | ToPrecision

  pure def reports(recv: Recv, args: Args, call: Call, method: Method): bool =
    method == ToFixed and args == NoArgs and call != OptCall and recv != NewBig

  var recv: Recv
  var args: Args
  var call: Call
  var method: Method
  var verdict: bool

  action step = {
    nondet recv0 = Set(NumVar, ParenLit, NewBig, CallRes).oneOf()
    nondet args0 = Set(NoArgs, Digits, Spread).oneOf()
    nondet call0 = Set(Plain, OptCall, OptMember).oneOf()
    nondet method0 = Set(ToFixed, ToPrecision).oneOf()
    all { recv' = recv0, args' = args0, call' = call0, method' = method0, verdict' = reports(recv0, args0, call0, method0) }
  }

  action init = step
}
