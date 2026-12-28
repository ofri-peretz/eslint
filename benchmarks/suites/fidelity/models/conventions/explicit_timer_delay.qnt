// Model of eslint-plugin-conventions/explicit-timer-delay.
module explicit_timer_delay {
  type Shape = Ok0 | Ok1 | Ok2 | Ok3 | Bad4 | Bad5 | Bad6

  pure def reports(shape: Shape): bool =
    Set(Bad4, Bad5, Bad6).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Ok0, Ok1, Ok2, Ok3, Bad4, Bad5, Bad6).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
