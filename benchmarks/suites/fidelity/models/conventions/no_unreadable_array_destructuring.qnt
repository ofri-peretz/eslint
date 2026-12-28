// Model of eslint-plugin-conventions/no-unreadable-array-destructuring.
module no_unreadable_array_destructuring {
  type Shape = Ok0 | Ok1 | Bad2 | Bad3

  pure def reports(shape: Shape): bool =
    Set(Bad2, Bad3).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Ok0, Ok1, Bad2, Bad3).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
