// Model of eslint-plugin-modernization/prefer-array-from-map.
// Written from docs/rules/prefer-array-from-map.md: Prefer the mapping argument of `Array.from()` over a following `.map()`.
module prefer_array_from_map {
  type Shape = FromMapInline | FromMapRef | FromWithMapper | FromMapThisArg | BufferFromMap | ShadowedArray | PlainMap

  pure def reports(s: Shape): bool =
    Set(FromMapInline, FromMapRef).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(FromMapInline, FromMapRef, FromWithMapper, FromMapThisArg, BufferFromMap, ShadowedArray, PlainMap).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
