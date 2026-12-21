// Model of eslint-plugin-maintainability/no-duplicate-string.
// Written from docs/rules/no-duplicate-string.md: a string of 10+ characters with a separator used 3 or more times is reported.
module no_duplicate_string {
  type Shape = Twice | Thrice | Short | ImportSource | ObjectKey

  pure def reports(s: Shape): bool = Set(Thrice).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Twice, Thrice, Short, ImportSource, ObjectKey).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
