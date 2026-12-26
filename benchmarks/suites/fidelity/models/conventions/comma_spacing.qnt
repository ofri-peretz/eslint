// Model of eslint-plugin-conventions/comma-spacing.
// A comma has no space before it and one space after it.
module comma_spacing {
  type Shape = Before | Glued | Normal | Trailing | Holes | Double

  pure def reports(shape: Shape): bool =
    Set(Before, Glued, Double).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Before, Glued, Normal, Trailing, Holes, Double).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
