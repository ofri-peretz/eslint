// Model of eslint-plugin-modernization/prefer-array-flat-map.
// Written from docs/rules/prefer-array-flat-map.md: Prefer `.flatMap(…)` over `.map(…).flat()`.
module prefer_array_flat_map {
  type Shape = MapFlat | MapFlatOne | MapFlatTwo | FlatMap | FilterFlat | MapOnly | ReactChildren

  pure def reports(s: Shape): bool =
    Set(MapFlat, MapFlatOne).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(MapFlat, MapFlatOne, MapFlatTwo, FlatMap, FilterFlat, MapOnly, ReactChildren).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
