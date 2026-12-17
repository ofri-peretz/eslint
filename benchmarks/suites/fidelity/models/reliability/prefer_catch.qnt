// Model of eslint-plugin-reliability/prefer-catch.
// Written from docs/rules/prefer-catch.md: a `.then()` call with two arguments (a success and an error handler)
// is reported. Not reported: `.then()` with fewer than two arguments, `.catch()` / `.finally()`, or a call with a
// spread argument.
module prefer_catch {
  type Shape = ThenZero | ThenOne | ThenTwo | ThenNullFn | ThenUndefinedFn | ThenThree | ThenSpread | CatchOne | FinallyTwo

  pure def reports(s: Shape): bool = Set(ThenTwo, ThenNullFn, ThenUndefinedFn, ThenThree).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ThenZero, ThenOne, ThenTwo, ThenNullFn, ThenUndefinedFn, ThenThree, ThenSpread, CatchOne, FinallyTwo).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
