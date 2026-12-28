// Model of eslint-plugin-conventions/class-reference-in-static-methods.
// Static methods refer to their own class and superclass in one way.
module class_reference_in_static_methods {
  type Shape = Name | This | Write | Instance | Super | Construct

  pure def reports(shape: Shape): bool =
    Set(Name, Super).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Name, This, Write, Instance, Super, Construct).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
