// Model of eslint-plugin-maintainability/no-redundant-assignment.
// Written from docs/rules/no-redundant-assignment.md: Assigning a variable the same literal or identifier it already holds, with only simple assignments in between, is a leftover from an edit. The rule follows one statement list (a block or the program) and forgets everything at the first statement it does not understand, such as a call, a branch or a loop.
module no_redundant_assignment {
  type Scenario = RepeatedLiteral | DifferentValue | CallInBetween | CopyRepeated | CopySourceWritten

  pure def reports(c: Scenario): bool =
    Set(RepeatedLiteral, CopyRepeated).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(RepeatedLiteral, DifferentValue, CallInBetween, CopyRepeated, CopySourceWritten).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
