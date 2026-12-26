// Model of eslint-plugin-conventions/public-static-readonly.
// A public static class field is `readonly`.
module public_static_readonly {
  type Shape = Mutable | Readonly | Private | Hash | Instance | Computed

  pure def reports(shape: Shape): bool =
    Set(Mutable, Computed).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Mutable, Readonly, Private, Hash, Instance, Computed).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
