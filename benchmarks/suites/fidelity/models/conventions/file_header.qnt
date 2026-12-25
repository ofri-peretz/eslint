// Model of eslint-plugin-conventions/file-header.
// A file starts with a header comment matching a configured format.
module file_header {
  type Shape = Missing | Matching | Other | After | Block | Empty

  pure def reports(shape: Shape): bool =
    Set(Missing, Other, After, Empty).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Missing, Matching, Other, After, Block, Empty).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
