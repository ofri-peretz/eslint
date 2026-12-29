// Model of eslint-plugin-maintainability/no-unused-vars.
// Written from docs/rules/no-unused-vars.md.
module no_unused_vars {
  type Shape = UnusedLocal | UnusedFn | OnlyWritten | Read | Module | Param | RestSibling

  pure def reports(s: Shape): bool = Set(UnusedLocal, UnusedFn, OnlyWritten).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(UnusedLocal, UnusedFn, OnlyWritten, Read, Module, Param, RestSibling).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
