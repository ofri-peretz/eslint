// Model of eslint-plugin-modernization/prefer-add-event-listener-options.
// Written from docs/rules/prefer-add-event-listener-options.md: Prefer an options object over a boolean in `.addEventListener()`.
module prefer_add_event_listener_options {
  type Shape = True | False | Options | Variable | NoThird | FourArgs | Remove | Computed

  pure def reports(s: Shape): bool =
    Set(True, False, Computed).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(True, False, Options, Variable, NoThird, FourArgs, Remove, Computed).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
