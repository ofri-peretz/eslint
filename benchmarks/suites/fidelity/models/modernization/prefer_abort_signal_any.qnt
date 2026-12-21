// Model of eslint-plugin-modernization/prefer-abort-signal-any.
// Written from docs/rules/prefer-abort-signal-any.md: Prefer `AbortSignal.any([...])` over an `AbortController` aborted by the `abort` listeners of several signals.
module prefer_abort_signal_any {
  type Shape = Two | One | Same | Extra | Manual | Native

  pure def reports(s: Shape): bool =
    Set(Two).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Two, One, Same, Extra, Manual, Native).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
