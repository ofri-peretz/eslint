// Model of eslint-plugin-modernization/prefer-await.
// Written from docs/rules/prefer-await.md: Prefer `await` over `.then()`, `.catch()` and `.finally()` chains.
module prefer_await {
  type Shape = Then | Catch | Finally | ThenChain | VoidDiscard | NoArgs | Await

  pure def reports(s: Shape): bool =
    Set(Then, Catch, Finally, ThenChain, NoArgs).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Then, Catch, Finally, ThenChain, VoidDiscard, NoArgs, Await).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
