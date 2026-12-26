// Model of eslint-plugin-conventions/too-many-break-or-continue-in-loop.
// A loop has at most `max` `break` and `continue` statements.
module too_many_break_or_continue_in_loop {
  type Shape = One | Two | While | Switch | Nested | Label

  pure def reports(shape: Shape): bool =
    Set(Two, While, Label).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(One, Two, While, Switch, Nested, Label).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
