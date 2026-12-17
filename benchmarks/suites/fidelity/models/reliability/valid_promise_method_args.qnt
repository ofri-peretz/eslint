// Model of eslint-plugin-reliability/valid-promise-method-args.
// Written from docs/rules/valid-promise-method-args.md: by argument count, `Promise.resolve` / `Promise.reject`
// take 0 or 1, `.then` takes 1 or 2, and `Promise.all` / `allSettled` / `any` / `race`, `.catch` and `.finally`
// take exactly 1; anything else is reported. Not reported: a call with a spread argument, whose count is unknown.
module valid_promise_method_args {
  type Method = Then | Catch | Finally | Resolve | Reject | All | Race
  type Args = Zero | One | Two | Three | Spread

  pure def count(a: Args): int = match a {
    | Zero => 0
    | One => 1
    | Two => 2
    | Three => 3
    | Spread => 1
  }

  pure def reports(m: Method, a: Args): bool = {
    val n = count(a)
    if (a == Spread) false
    else match m {
      | Then => n < 1 or n > 2
      | Resolve => n > 1
      | Reject => n > 1
      | _ => n != 1
    }
  }

  var method: Method
  var args: Args
  var verdict: bool

  action step = {
    nondet m = Set(Then, Catch, Finally, Resolve, Reject, All, Race).oneOf()
    nondet a = Set(Zero, One, Two, Three, Spread).oneOf()
    all { method' = m, args' = a, verdict' = reports(m, a) }
  }

  action init = step
}
