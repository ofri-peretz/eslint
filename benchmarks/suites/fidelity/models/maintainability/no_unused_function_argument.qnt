// Model of eslint-plugin-maintainability/no-unused-function-argument.
// Written from docs/rules/no-unused-function-argument.md.
module no_unused_function_argument {
  type Shape = LastUnused | FirstUnused | Used | Underscore | Setter | Arguments | Property

  pure def reports(s: Shape): bool = Set(LastUnused, FirstUnused).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(LastUnused, FirstUnused, Used, Underscore, Setter, Arguments, Property).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
