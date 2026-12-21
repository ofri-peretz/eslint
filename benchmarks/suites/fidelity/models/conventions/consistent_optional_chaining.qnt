// Model of eslint-plugin-conventions/consistent-optional-chaining.
// Written from docs/rules/consistent-optional-chaining.md: Disallow a redundant `?.` after the same reference was already checked, and an unchecked access after an `||` check.
module consistent_optional_chaining {
  type Shape = Redundant | Missing | Plain | Safe | Other

  pure def reports(s: Shape): bool =
    Set(Redundant, Missing).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Redundant, Missing, Plain, Safe, Other).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
