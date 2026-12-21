// Model of eslint-plugin-maintainability/no-outer-scope-in-isolated-function.
// Written from docs/rules/no-outer-scope-in-isolated-function.md: Some functions are turned into text and run in another context: a worker, a browser page, a synchronous child process. A variable they capture from the surrounding scope does not exist there. A function is isolated when an `@isolated` comment precedes it (or its declaration, `export` or property) or when it is passed to `makeSynchronous` or `workerize`. Globals and the function's own variables are fine.
module no_outer_scope_in_isolated_function {
  type Scenario = MarkedUsesOuter | MarkedUsesLocal | MakeSynchronousUsesOuter | UnmarkedUsesOuter

  pure def reports(c: Scenario): bool =
    Set(MarkedUsesOuter, MakeSynchronousUsesOuter).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(MarkedUsesOuter, MarkedUsesLocal, MakeSynchronousUsesOuter, UnmarkedUsesOuter).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
