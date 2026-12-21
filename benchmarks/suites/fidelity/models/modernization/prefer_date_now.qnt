// Model of eslint-plugin-modernization/prefer-date-now.
// Written from docs/rules/prefer-date-now.md: Prefer `Date.now()` over creating a `Date` object only to read its timestamp.
module prefer_date_now {
  type Shape = GetTime | ValueOf | UnaryPlus | NumberCall | DateNow | WithArg | Variable | ToIso

  pure def reports(s: Shape): bool =
    Set(GetTime, ValueOf, UnaryPlus, NumberCall).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(GetTime, ValueOf, UnaryPlus, NumberCall, DateNow, WithArg, Variable, ToIso).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
