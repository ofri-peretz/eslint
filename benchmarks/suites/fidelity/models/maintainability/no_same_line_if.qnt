// Model of eslint-plugin-maintainability/no-same-line-if.
// Written from docs/rules/no-same-line-if.md: an `if` that starts on the line where the previous
// multi-line `if` statement ended is reported, whether or not that previous `if` has an `else`.
// Not reported: two `if`s that both sit on one line, an `if` after a statement that is not an
// `if`, and an `else if`, which is one statement.
module no_same_line_if {
  type Shape = SameLine | NewLine | BothOneLine | AfterOtherStmt | ElseIfChain | AfterIfWithElse

  pure def reports(s: Shape): bool = Set(SameLine, AfterIfWithElse).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(SameLine, NewLine, BothOneLine, AfterOtherStmt, ElseIfChain, AfterIfWithElse).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
