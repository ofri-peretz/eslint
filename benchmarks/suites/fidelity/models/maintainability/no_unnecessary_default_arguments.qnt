// Model of eslint-plugin-maintainability/no-unnecessary-default-arguments.
// Written from docs/rules/no-unnecessary-default-arguments.md: A trailing argument that equals its parameter default in a function declared in the same file repeats what the call would already get. Only a run of trailing matches is redundant; a spread argument or a reassigned callee is left alone.
module no_unnecessary_default_arguments {
  type Scenario = AllDefaults | TrailingDefault | DiffersLast | NoArgs | SpreadArg | ReassignedCallee

  pure def reports(c: Scenario): bool =
    Set(AllDefaults, TrailingDefault).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(AllDefaults, TrailingDefault, DiffersLast, NoArgs, SpreadArg, ReassignedCallee).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
