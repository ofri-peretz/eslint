// Model of eslint-plugin-conventions/no-todo-tag.
// Written from docs/rules/no-todo-tag.md: Disallow `TODO` comments that no ticket tracks.
module no_todo_tag {
  type Shape = Bare | Lower | Block | Ticket | Embedded | Plain

  pure def reports(s: Shape): bool =
    Set(Bare, Lower, Block).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Bare, Lower, Block, Ticket, Embedded, Plain).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
