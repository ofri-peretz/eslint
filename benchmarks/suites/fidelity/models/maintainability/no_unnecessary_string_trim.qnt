// Model of eslint-plugin-maintainability/no-unnecessary-string-trim.
// Written from docs/rules/no-unnecessary-string-trim.md: a trim() before startsWith or endsWith that only needs one side is reported.
module no_unnecessary_string_trim {
  type Shape = Starts | Ends | TrailingSpace | Position | OneSide | UnknownReceiver

  pure def reports(s: Shape): bool = Set(Starts, Ends).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Starts, Ends, TrailingSpace, Position, OneSide, UnknownReceiver).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
