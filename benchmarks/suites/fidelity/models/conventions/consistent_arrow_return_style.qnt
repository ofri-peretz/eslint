// Model of eslint-plugin-conventions/consistent-arrow-return-style.
// A multiline arrow body uses a block, and a one-line return does not.
module consistent_arrow_return_style {
  type Shape = Chain | Concise | Block | Object | Work | Comment

  pure def reports(shape: Shape): bool =
    Set(Chain, Block).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Chain, Concise, Block, Object, Work, Comment).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
