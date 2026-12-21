// Model of eslint-plugin-maintainability/no-unnecessary-array-splice-count.
// Written from docs/rules/no-unnecessary-array-splice-count.md: a count of Infinity or the receiver's own length reports.
module no_unnecessary_array_splice_count {
  type Scenario = SpliceInfinity | SpliceLength | SpliceTwo | SpliceVariable | SpliceNoCount

  pure def reports(c: Scenario): bool =
    Set(SpliceInfinity, SpliceLength).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(SpliceInfinity, SpliceLength, SpliceTwo, SpliceVariable, SpliceNoCount).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
