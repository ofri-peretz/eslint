// Model of eslint-plugin-maintainability/no-misleading-unbraced-body.
// Written from docs/rules/no-misleading-unbraced-body.md: a statement that follows an unbraced
// `if`, `for`, `for-in`, `for-of` or `while` body and is indented deeper than the owner (or sits
// on the owner's own line) reads as if it were in the body, and is reported. Not reported: a
// braced body, an `if` with an `else`, and a following statement that lines up with the owner
// or is dedented below it.
module no_misleading_unbraced_body {
  type Owner = If | For | ForIn | ForOf | While | IfElse | Braced
  type After = Indented | Aligned | Dedented | SameLine

  pure def reports(o: Owner, n: After): bool =
    Set(If, For, ForIn, ForOf, While).contains(o) and Set(Indented, SameLine).contains(n)

  var owner: Owner
  var follower: After
  var verdict: bool

  action step = {
    nondet o = Set(If, For, ForIn, ForOf, While, IfElse, Braced).oneOf()
    nondet n = Set(Indented, Aligned, Dedented, SameLine).oneOf()
    all { owner' = o, follower' = n, verdict' = reports(o, n) }
  }

  action init = step
}
