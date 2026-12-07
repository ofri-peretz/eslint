// Model of eslint-plugin-maintainability/no-redundant-jump.
// Written from docs/rules/no-redundant-jump.md: a bare `return;` that is the last thing its
// function does, or a bare `continue;` that is the last thing its loop body does, is reported.
// The tail is followed through blocks and both arms of a trailing `if`. Not reported: a
// `return` with a value, a labelled `continue`, a jump that is not last, a jump inside `try`,
// `switch` or a labelled statement, and a `return` inside a loop.
module no_redundant_jump {
  type Kind = Return | ReturnValue | Continue | LabeledContinue
  type Container = Function | ArrowBlock | ForOf | While
  type Position = Last | NotLast | IfTail | ElseTail | InTry | InSwitch | InLabeled

  pure def reports(k: Kind, c: Container, p: Position): bool =
    Set(Last, IfTail, ElseTail).contains(p) and
    ((k == Return and Set(Function, ArrowBlock).contains(c)) or
     (k == Continue and Set(ForOf, While).contains(c)))

  var kind: Kind
  var container: Container
  var position: Position
  var verdict: bool

  action step = {
    nondet k = Set(Return, ReturnValue, Continue, LabeledContinue).oneOf()
    // A `continue` is only valid inside a loop.
    nondet c = (if (Set(Continue, LabeledContinue).contains(k)) Set(ForOf, While)
                else Set(Function, ArrowBlock, ForOf, While)).oneOf()
    nondet p = Set(Last, NotLast, IfTail, ElseTail, InTry, InSwitch, InLabeled).oneOf()
    all {
      kind' = k, container' = c, position' = p,
      verdict' = reports(k, c, p),
    }
  }

  action init = step
}
