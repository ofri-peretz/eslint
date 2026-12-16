// Model of eslint-plugin-modernization/no-global-this.
// Written from docs/rules/no-global-this.md: Disallow `this` at the top level of a module or script.
module no_global_this {
  type Shape = Assign | Call | Arrow | Method | Func | Field | Global

  pure def reports(s: Shape): bool =
    Set(Assign, Call, Arrow).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Assign, Call, Arrow, Method, Func, Field, Global).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
