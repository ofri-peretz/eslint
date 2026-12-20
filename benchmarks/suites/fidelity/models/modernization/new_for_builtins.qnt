// Model of eslint-plugin-modernization/new-for-builtins.
// Written from docs/rules/new-for-builtins.md: Require `new` for object-like built-ins and forbid it for primitive wrappers.
module new_for_builtins {
  type Shape = CallMap | CallError | CallDate | NewString | NewNumber | NewMap | CallString | CallNumber | Other

  pure def reports(s: Shape): bool =
    Set(CallMap, CallError, CallDate, NewString, NewNumber).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(CallMap, CallError, CallDate, NewString, NewNumber, NewMap, CallString, CallNumber, Other).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
