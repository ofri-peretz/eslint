// Model of eslint-plugin-conventions/no-undefined-assignment.
// `undefined` is not assigned as a value.
module no_undefined_assignment {
  type Shape = Declare | Assign | Bare | Null | Returns | Compare

  pure def reports(shape: Shape): bool =
    Set(Declare, Assign).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Declare, Assign, Bare, Null, Returns, Compare).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
