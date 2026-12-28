// Model of eslint-plugin-conventions/catch-error-name.
// Caught errors and rejection handlers use one parameter name.
module catch_error_name {
  type Shape = Short | Expected | Suffix | Unused | Promise | Schema

  pure def reports(shape: Shape): bool =
    Set(Short, Promise).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Short, Expected, Suffix, Unused, Promise, Schema).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
