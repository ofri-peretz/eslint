// Model of eslint-plugin-modernization/prefer-while.
// Written from docs/rules/prefer-while.md: Prefer `while` over a `for` loop that has only a test.
module prefer_while {
  type Shape = TestOnly | Init | Update | Infinite | While

  pure def reports(s: Shape): bool =
    Set(TestOnly).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(TestOnly, Init, Update, Infinite, While).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
