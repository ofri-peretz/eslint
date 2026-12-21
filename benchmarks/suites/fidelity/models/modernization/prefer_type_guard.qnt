// Model of eslint-plugin-modernization/prefer-type-guard.
// Written from docs/rules/prefer-type-guard.md: a function annotated `boolean`
// whose whole body returns ONE type test of its own required identifier
// parameter (`typeof p === 'T'`, `p instanceof C`, the built-in
// `Array.isArray(p)`) should declare `p is T`. Everything the rule cannot name
// a predicate type for (compound, negated, property tests) or that is already a
// predicate / unannotated stays silent.
module prefer_type_guard {
  type Shape = TypeofDecl | TypeofArrow | InstanceofArrow | IsArray | Predicate | NoAnnotation | Compound | Negated | Property | LocalArray | Optional | ExtraStatement

  pure def reports(s: Shape): bool =
    Set(TypeofDecl, TypeofArrow, InstanceofArrow, IsArray).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(TypeofDecl, TypeofArrow, InstanceofArrow, IsArray, Predicate, NoAnnotation, Compound, Negated, Property, LocalArray, Optional, ExtraStatement).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
