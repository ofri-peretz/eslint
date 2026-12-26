// Model of eslint-plugin-maintainability/no-useless-length-check.
// Written from docs/rules/no-useless-length-check.md: a length guard that some, every or a loop already handles is reported.
module no_useless_length_check {
  type Shape = AndSome | OrEvery | IfLoop | AndEvery | OrSome | UnknownReceiver | UnknownCallback

  pure def reports(s: Shape): bool = Set(AndSome, OrEvery, IfLoop).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(AndSome, OrEvery, IfLoop, AndEvery, OrSome, UnknownReceiver, UnknownCallback).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
