// Model of eslint-plugin-maintainability/no-unnecessary-slice-end.
// Written from docs/rules/no-unnecessary-slice-end.md: an end argument of length or Infinity is reported.
module no_unnecessary_slice_end {
  type Shape = Length | Infinity | PositiveInfinity | NoEnd | RealEnd | UnknownReceiver

  pure def reports(s: Shape): bool = Set(Length, Infinity, PositiveInfinity).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Length, Infinity, PositiveInfinity, NoEnd, RealEnd, UnknownReceiver).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
