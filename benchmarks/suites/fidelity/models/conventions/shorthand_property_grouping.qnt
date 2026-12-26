// Model of eslint-plugin-conventions/shorthand-property-grouping.
// Shorthand properties are grouped at the start or the end of an object literal.
module shorthand_property_grouping {
  type Shape = Start | End | Middle | Spread | AllShort | Both

  pure def reports(shape: Shape): bool =
    Set(Middle, Both).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Start, End, Middle, Spread, AllShort, Both).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
