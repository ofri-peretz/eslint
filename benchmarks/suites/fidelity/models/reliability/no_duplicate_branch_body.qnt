// Model of eslint-plugin-reliability/no-duplicate-branch-body.
// Two branches of one if/else chain or switch with the same multi-statement body.
// Reported: a repeated else-if body, an else repeating an earlier branch, two cases
// with one body. Not reported: single-statement bodies, distinct bodies, stacked
// case labels, and chains where every branch matches (no-all-identical-branches).
module no_duplicate_branch_body {
  type Shape = ElseIf | ElseRepeat | Cases | Single | Distinct | Stacked | AllSame

  pure def reports(s: Shape): bool = Set(ElseIf, ElseRepeat, Cases).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ElseIf, ElseRepeat, Cases, Single, Distinct, Stacked, AllSame).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
