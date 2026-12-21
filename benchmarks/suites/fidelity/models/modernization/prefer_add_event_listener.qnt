// Model of eslint-plugin-modernization/prefer-add-event-listener.
// Written from docs/rules/prefer-add-event-listener.md: Prefer `addEventListener` over assigning a function to an `on<event>` property.
module prefer_add_event_listener {
  type Shape = Assign | Identifier | Clear | OnError | Unknown | Listener

  pure def reports(s: Shape): bool =
    Set(Assign, Identifier).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Assign, Identifier, Clear, OnError, Unknown, Listener).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
