// Model of eslint-plugin-modernization/no-global-this.
// Covers sonarjs/no-global-this (`this.x` reads and writes at the top level) and any other top-level `this`.
// Written from docs/rules/no-global-this.md: Disallow `this` at the top level of a module or script.
module no_global_this {
  type Shape = Assign | Call | Arrow | Method | Func | Field | Global | Read | Argument | NestedArrow | ThisParam | StaticBlock | Template

  pure def reports(s: Shape): bool =
    Set(Assign, Call, Arrow, Read, Argument, NestedArrow, Template).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Assign, Call, Arrow, Method, Func, Field, Global, Read, Argument, NestedArrow, ThisParam, StaticBlock, Template).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
