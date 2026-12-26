// Model of eslint-plugin-maintainability/no-useless-recursion.
// Written from docs/rules/no-useless-recursion.md: a tail call of the function itself is reported.
module no_useless_recursion {
  type Shape = Tail | NotTail | Member | InTry | Generator | Shadowed | Loop

  pure def reports(s: Shape): bool = Set(Tail).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Tail, NotTail, Member, InTry, Generator, Shadowed, Loop).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
