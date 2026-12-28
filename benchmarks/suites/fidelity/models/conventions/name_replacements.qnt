// Model of eslint-plugin-conventions/name-replacements.
module name_replacements {
  type Shape = Ok0 | Ok1 | Ok2 | Ok3 | Bad4 | Bad5 | Bad6 | Bad7

  pure def reports(shape: Shape): bool =
    Set(Bad4, Bad5, Bad6, Bad7).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Ok0, Ok1, Ok2, Ok3, Bad4, Bad5, Bad6, Bad7).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
