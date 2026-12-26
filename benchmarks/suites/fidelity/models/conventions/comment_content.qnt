// Model of eslint-plugin-conventions/comment-content.
// Comments spell technical names the way their owners do.
module comment_content {
  type Shape = Lower | Proper | Path | Span | Code | Mixed

  pure def reports(shape: Shape): bool =
    Set(Lower, Mixed).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Lower, Proper, Path, Span, Code, Mixed).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
