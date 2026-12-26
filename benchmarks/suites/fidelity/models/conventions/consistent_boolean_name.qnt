// Model of eslint-plugin-conventions/consistent-boolean-name.
// Names that hold or return a boolean read as a question.
module consistent_boolean_name {
  type Shape = Literal | Prefixed | Compare | Number | Typed | Constant

  pure def reports(shape: Shape): bool =
    Set(Literal, Compare, Typed).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Literal, Prefixed, Compare, Number, Typed, Constant).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
