// Model of eslint-plugin-maintainability/no-unnecessary-splice.
// Written from docs/rules/no-unnecessary-splice.md: a splice that shift, pop, unshift, push or length express is reported.
module no_unnecessary_splice {
  type Shape = Shift | Pop | Unshift | Push | Clear | ResultUsed | Middle | UnknownReceiver

  pure def reports(s: Shape): bool = Set(Shift, Pop, Unshift, Push, Clear).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Shift, Pop, Unshift, Push, Clear, ResultUsed, Middle, UnknownReceiver).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
