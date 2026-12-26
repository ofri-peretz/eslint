// Model of eslint-plugin-maintainability/no-useless-collection-argument.
// Written from docs/rules/no-useless-collection-argument.md: an empty argument to a collection constructor is reported.
module no_useless_collection_argument {
  type Shape = EmptyArray | Null | Undefined | EmptyString | Fallback | Variable | WeakFallback | Shadowed

  pure def reports(s: Shape): bool = Set(EmptyArray, Null, Undefined, EmptyString, Fallback).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(EmptyArray, Null, Undefined, EmptyString, Fallback, Variable, WeakFallback, Shadowed).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
