// Model of eslint-plugin-maintainability/no-unused-builtin-method-return.
// Written from docs/rules/no-unused-builtin-method-return.md: a dropped result of a non-mutating array method is reported.
module no_unused_builtin_method_return {
  type Shape = MapCall | Filter | Slice | ForEach | Voided | Used | UnknownReceiver

  pure def reports(s: Shape): bool = Set(MapCall, Filter, Slice).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(MapCall, Filter, Slice, ForEach, Voided, Used, UnknownReceiver).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
