// Model of eslint-plugin-conventions/use-type-alias.
// A union or intersection type written repeatedly gets a type alias.
module use_type_alias {
  type Shape = Thrice | Twice | Reordered | Nullable | Aliased | Pair

  pure def reports(shape: Shape): bool =
    Set(Thrice, Reordered).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Thrice, Twice, Reordered, Nullable, Aliased, Pair).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
