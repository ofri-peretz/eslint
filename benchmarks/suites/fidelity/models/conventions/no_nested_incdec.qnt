// Model of eslint-plugin-conventions/no-nested-incdec.
// `++` and `--` are statements of their own.
module no_nested_incdec {
  type Shape = Statement | Index | ForUpdate | ForSequence | Argument | Condition

  pure def reports(shape: Shape): bool =
    Set(Index, Argument, Condition).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Statement, Index, ForUpdate, ForSequence, Argument, Condition).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
