// Model of eslint-plugin-modernization/throw-new-error.
// Written from docs/rules/throw-new-error.md: Require `new` when throwing a built-in error.
module throw_new_error {
  type Shape = Bare | BareType | New | Variable | Factory | Member | Custom

  pure def reports(s: Shape): bool =
    Set(Bare, BareType).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Bare, BareType, New, Variable, Factory, Member, Custom).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
