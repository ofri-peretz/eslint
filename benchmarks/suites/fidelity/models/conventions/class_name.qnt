// Model of eslint-plugin-conventions/class-name.
// Written from docs/rules/class-name.md: Enforce a naming format on classes and interfaces (PascalCase by default).
module class_name {
  type Shape = Snake | Pascal | Anon | Lower

  pure def reports(s: Shape): bool =
    Set(Snake, Lower).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Snake, Pascal, Anon, Lower).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
