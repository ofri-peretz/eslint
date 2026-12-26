// Model of eslint-plugin-conventions/no-sonar-comments.
// No `NOSONAR` comments.
module no_sonar_comments {
  type Shape = Line | Block | Lower | Plain | String | Word

  pure def reports(shape: Shape): bool =
    Set(Line, Block, Lower).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Line, Block, Lower, Plain, String, Word).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
