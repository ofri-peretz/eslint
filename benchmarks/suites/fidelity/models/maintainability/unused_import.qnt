// Model of eslint-plugin-maintainability/unused-import.
// Written from docs/rules/unused-import.md.
module unused_import {
  type Shape = Unused | Partial | Used | AsType | JsDocLink | React | SideEffect

  pure def reports(s: Shape): bool = Set(Unused, Partial).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Unused, Partial, Used, AsType, JsDocLink, React, SideEffect).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
