// Model of eslint-plugin-maintainability/no-nested-functions.
// Written from docs/rules/no-nested-functions.md: a function nested more than 5 deep is reported; test callbacks do not count.
module no_nested_functions {
  type Shape = Five | Six | SixBehindTestCallbacks

  pure def reports(s: Shape): bool = Set(Six).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Five, Six, SixBehindTestCallbacks).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
