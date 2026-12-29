// Model of eslint-plugin-react-features/no-generated-jsx-key.
// A key built from Math.random() or Date.now() (the call, a template or + chain
// holding it, toString() / String() of it) is new each render. Documented as not
// followed: a variable first, other generators, any other wrapping call.
module no_generated_jsx_key {
  type Expr = Random | Now | Bracket | Template | Concat | ToStr | StringOf | StableId | StableTemplate | OwnMath | ViaVariable | Uuid | Sliced
  type Slot = KeyOnDom | KeyOnComponent | OtherProp

  pure def reports(expr: Expr, slot: Slot): bool =
    slot != OtherProp and Set(Random, Now, Bracket, Template, Concat, ToStr, StringOf).contains(expr)

  var expr: Expr
  var slot: Slot
  var verdict: bool

  action step = {
    nondet expr0 = Set(Random, Now, Bracket, Template, Concat, ToStr, StringOf, StableId, StableTemplate, OwnMath, ViaVariable, Uuid, Sliced).oneOf()
    nondet slot0 = Set(KeyOnDom, KeyOnComponent, OtherProp).oneOf()
    all { expr' = expr0, slot' = slot0, verdict' = reports(expr0, slot0) }
  }

  action init = step
}
