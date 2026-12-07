// Model of eslint-plugin-maintainability/prefer-direct-boolean-return.
// Written from docs/rules/prefer-direct-boolean-return.md: an `if` that returns `true` in one
// branch and `false` in the other (an `else`, or the statement right after it) restates its
// condition. Reported: that pair, braced or bare, in a function body or a `case`. Not
// reported: both branches return the same literal, either returns anything but `true` or
// `false`, a branch that does more than return, or an `else if` chain.
module prefer_direct_boolean_return {
  type Shape = IfElse | IfThenNext | ElseIfChain
  type Value = True | False | Other
  type Branch = Bare | Braced | BracedWithExtra
  type Context = FunctionBody | SwitchCase

  pure def reports(sh: Shape, first: Value, second: Value, br: Branch): bool =
    sh != ElseIfChain and br != BracedWithExtra and
    Set(True, False).contains(first) and Set(True, False).contains(second) and first != second

  var shape: Shape
  var first: Value
  var second: Value
  var branch: Branch
  var context: Context
  var verdict: bool

  action step = {
    nondet sh = Set(IfElse, IfThenNext, ElseIfChain).oneOf()
    nondet f = Set(True, False, Other).oneOf()
    nondet s = Set(True, False, Other).oneOf()
    nondet b = Set(Bare, Braced, BracedWithExtra).oneOf()
    nondet c = Set(FunctionBody, SwitchCase).oneOf()
    all {
      shape' = sh, first' = f, second' = s, branch' = b, context' = c,
      verdict' = reports(sh, f, s, b),
    }
  }

  action init = step
}
