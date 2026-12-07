// Model of eslint-plugin-reliability/no-combined-case-values.
// A `case` takes one expression: `case 'a', 'b':` matches only 'b' and
// `case 'a' || 'b':` only 'a'. Reported: a comma, `||` or `&&` case test. Not
// reported: a single value, stacked cases, and any test under `switch (true)` /
// `switch (false)`, where each case is a condition by design.
module no_combined_case_values {
  type Shape = Comma | Or | And | Single | Stacked | SwitchTrueOr

  pure def reports(s: Shape): bool = Set(Comma, Or, And).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Comma, Or, And, Single, Stacked, SwitchTrueOr).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
