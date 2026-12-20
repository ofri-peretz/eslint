// Model of eslint-plugin-maintainability/no-redundant-boolean-literal.
// Written from docs/rules/no-redundant-boolean-literal.md: `x == true`, `x && true`, `false || x` and `!true` say nothing a plain condition would not. The rule reports the literal. `x || false` is reported only in a condition (an `if` test or a ternary test), where only truthiness matters. Strict comparison (`===`) keeps its type check and is not reported.
module no_redundant_boolean_literal {
  type Scenario = LooseEqualsTrue | StrictEqualsTrue | AndTrue | FalseOr | OrFalseAsValue | OrFalseInIf | NotTrue | NotVariable

  pure def reports(c: Scenario): bool =
    Set(LooseEqualsTrue, AndTrue, FalseOr, OrFalseInIf, NotTrue).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(LooseEqualsTrue, StrictEqualsTrue, AndTrue, FalseOr, OrFalseAsValue, OrFalseInIf, NotTrue, NotVariable).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
