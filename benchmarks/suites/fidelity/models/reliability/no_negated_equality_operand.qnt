// Model of eslint-plugin-reliability/no-negated-equality-operand.
// Written from docs/rules/no-negated-equality-operand.md: `!a === b` compares the negated
// `a`, not the negated comparison. Reported: an equality operator whose left operand is a bare
// `!x`. Not reported: `!!x`, `(!x)`, a plain operand, or a relational operator.
module no_negated_equality_operand {
  type Left = Bang | DoubleBang | ParenBang | Plain
  type Op = StrictEq | StrictNe | LooseEq | LooseNe | Less

  pure def reports(l: Left, o: Op): bool = l == Bang and o != Less

  var left: Left
  var op: Op
  var verdict: bool

  action step = {
    nondet l = Set(Bang, DoubleBang, ParenBang, Plain).oneOf()
    nondet o = Set(StrictEq, StrictNe, LooseEq, LooseNe, Less).oneOf()
    all { left' = l, op' = o, verdict' = reports(l, o) }
  }

  action init = step
}
