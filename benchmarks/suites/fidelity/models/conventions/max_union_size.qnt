// Model of eslint-plugin-conventions/max-union-size.
// A large union type is declared once, as a type alias.
module max_union_size {
  type Shape = InlineFour | InlineThree | Alias | PickKeys | Property | OmitKeys

  pure def reports(shape: Shape): bool =
    Set(InlineFour, Property).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(InlineFour, InlineThree, Alias, PickKeys, Property, OmitKeys).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
