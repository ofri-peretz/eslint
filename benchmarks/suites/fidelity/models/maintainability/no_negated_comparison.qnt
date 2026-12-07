// Model of eslint-plugin-maintainability/no-negated-comparison.
// Written from docs/rules/no-negated-comparison.md: `!` applied to an equality comparison
// (`===`, `!==`, `==`, `!=`) is reported wherever it appears. Not reported: a negated
// relational comparison, whose inverse differs for NaN, or a negated logical expression or
// plain value.
module no_negated_comparison {
  type Op = StrictEq | StrictNe | LooseEq | LooseNe | Less | LessEq | And | Plain
  type Position = IfTest | Return | Argument

  pure def reports(op: Op): bool = Set(StrictEq, StrictNe, LooseEq, LooseNe).contains(op)

  var op: Op
  var position: Position
  var verdict: bool

  action step = {
    nondet o = Set(StrictEq, StrictNe, LooseEq, LooseNe, Less, LessEq, And, Plain).oneOf()
    nondet p = Set(IfTest, Return, Argument).oneOf()
    all { op' = o, position' = p, verdict' = reports(o) }
  }

  action init = step
}
