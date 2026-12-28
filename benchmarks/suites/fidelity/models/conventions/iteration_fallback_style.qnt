// Model of eslint-plugin-conventions/iteration-fallback-style.
module iteration_fallback_style {
  type Shape = Ok0 | Ok1 | Ok2 | Ok3 | Bad4 | Bad5

  pure def reports(shape: Shape): bool =
    Set(Bad4, Bad5).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Ok0, Ok1, Ok2, Ok3, Bad4, Bad5).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
