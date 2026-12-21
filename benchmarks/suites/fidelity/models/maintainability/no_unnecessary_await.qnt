// Model of eslint-plugin-maintainability/no-unnecessary-await.
// Written from docs/rules/no-unnecessary-await.md: Awaiting a value that can never be a promise (a literal, an array, an arithmetic result, a function, another await) only adds a microtask hop. A sequence is judged by its last operand. Awaiting a call, a member read or a variable is left alone.
module no_unnecessary_await {
  type Scenario = LiteralAwait | ArrayAwait | AwaitOfAwait | SequenceLiteral | CallAwait | IdentifierAwait

  pure def reports(c: Scenario): bool =
    Set(LiteralAwait, ArrayAwait, AwaitOfAwait, SequenceLiteral).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(LiteralAwait, ArrayAwait, AwaitOfAwait, SequenceLiteral, CallAwait, IdentifierAwait).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
