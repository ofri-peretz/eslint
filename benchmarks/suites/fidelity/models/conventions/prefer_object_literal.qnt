// Model of eslint-plugin-conventions/prefer-object-literal.
// An object is built in one literal.
module prefer_object_literal {
  type Shape = Filled | Literal | Reads | Apart | Computed | Proto

  pure def reports(shape: Shape): bool =
    Set(Filled, Computed).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Filled, Literal, Reads, Apart, Computed, Proto).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
