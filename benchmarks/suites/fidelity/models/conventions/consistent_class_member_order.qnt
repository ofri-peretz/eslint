// Model of eslint-plugin-conventions/consistent-class-member-order.
// Class members are declared in one group order.
module consistent_class_member_order {
  type Shape = MethodFirst | FieldFirst | StaticLast | Full | Depends | Constructor

  pure def reports(shape: Shape): bool =
    Set(MethodFirst, StaticLast, Constructor).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(MethodFirst, FieldFirst, StaticLast, Full, Depends, Constructor).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
