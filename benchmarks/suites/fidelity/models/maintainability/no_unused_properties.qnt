// Model of eslint-plugin-maintainability/no-unused-properties.
// Written from docs/rules/no-unused-properties.md: a property of a local object that is never read is reported.
module no_unused_properties {
  type Shape = Unread | UnreadBracket | AllRead | Passed | Exported | DynamicKey | NeverRead

  pure def reports(s: Shape): bool = Set(Unread, UnreadBracket).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Unread, UnreadBracket, AllRead, Passed, Exported, DynamicKey, NeverRead).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
