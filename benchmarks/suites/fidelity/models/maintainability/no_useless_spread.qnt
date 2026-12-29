// Model of eslint-plugin-maintainability/no-useless-spread.
// Written from docs/rules/no-useless-spread.md.
module no_useless_spread {
  type Shape = ArrayInArray | ObjectInObject | IterableArg | Clone | Concat | StableLoop

  pure def reports(s: Shape): bool = Set(ArrayInArray, ObjectInObject, IterableArg).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ArrayInArray, ObjectInObject, IterableArg, Clone, Concat, StableLoop).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
