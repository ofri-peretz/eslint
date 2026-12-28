// Model of eslint-plugin-conventions/consistent-template-literal-escape.
// A literal `${` in a template is escaped as `\${`.
module consistent_template_literal_escape {
  type Shape = Bad0 | Bad1 | Bad2 | Bad3 | Ok0 | Ok1 | Ok2 | Ok3

  pure def reports(shape: Shape): bool =
    Set(Bad0, Bad1, Bad2, Bad3).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Bad0, Bad1, Bad2, Bad3, Ok0, Ok1, Ok2, Ok3).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
