// Model of eslint-plugin-modernization/prefer-classlist-toggle.
// Written from docs/rules/prefer-classlist-toggle.md: Prefer `classList.toggle(name, force)` over choosing between `classList.add()` and `classList.remove()` with a condition.
module prefer_classlist_toggle {
  type Shape = IfElse | IfElseReverse | Ternary | DifferentClass | NoElse | Toggle

  pure def reports(s: Shape): bool =
    Set(IfElse, IfElseReverse, Ternary).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(IfElse, IfElseReverse, Ternary, DifferentClass, NoElse, Toggle).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
