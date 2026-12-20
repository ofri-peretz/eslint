// Model of eslint-plugin-conventions/consistent-date-clone.
// Written from docs/rules/consistent-date-clone.md: Disallow `new Date(date.getTime())`; pass the date itself.
module consistent_date_clone {
  type Shape = Clone | Direct | Args | Now | Other

  pure def reports(s: Shape): bool =
    Set(Clone).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Clone, Direct, Args, Now, Other).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
