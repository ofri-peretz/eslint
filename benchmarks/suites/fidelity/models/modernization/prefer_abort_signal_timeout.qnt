// Model of eslint-plugin-modernization/prefer-abort-signal-timeout.
// Written from docs/rules/prefer-abort-signal-timeout.md: Prefer `AbortSignal.timeout(ms)` over an `AbortController` that only a `setTimeout` aborts.
module prefer_abort_signal_timeout {
  type Shape = Timer | Handle | Reason | Other | Manual | Native

  pure def reports(s: Shape): bool =
    Set(Timer).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Timer, Handle, Reason, Other, Manual, Native).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
