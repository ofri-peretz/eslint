// Model of eslint-plugin-modernization/prefer-reflect-apply.
// Written from docs/rules/prefer-reflect-apply.md: Prefer `Reflect.apply()` over `Function#apply()`.
module prefer_reflect_apply {
  type Shape = Apply | ProtoApply | Reflect | One | Three | Spread | Call | Optional

  pure def reports(s: Shape): bool =
    Set(Apply, ProtoApply).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Apply, ProtoApply, Reflect, One, Three, Spread, Call, Optional).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
