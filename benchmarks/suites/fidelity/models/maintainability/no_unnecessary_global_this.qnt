// Model of eslint-plugin-maintainability/no-unnecessary-global-this.
// Written from docs/rules/no-unnecessary-global-this.md: Reading a built-in global through globalThis (globalThis.JSON) gives the same value as reading it directly. Existence checks, writes, optional chains and reads of names that are not known globals or are shadowed by a declaration are left alone.
module no_unnecessary_global_this {
  type Scenario = ReadCall | ReadValue | ExistenceCheck | WriteTarget | OptionalChain | UnknownName | ShadowedGlobalThis

  pure def reports(c: Scenario): bool =
    Set(ReadCall, ReadValue).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(ReadCall, ReadValue, ExistenceCheck, WriteTarget, OptionalChain, UnknownName, ShadowedGlobalThis).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
