// Model of eslint-plugin-maintainability/no-unnecessary-array-flat-map.
// Written from docs/rules/no-unnecessary-array-flat-map.md: flatMap whose callback returns a one-item array literal reports.
module no_unnecessary_array_flat_map {
  type Scenario = MapOne | TwoItems | BlockBody | AsyncArrow | Spread

  pure def reports(c: Scenario): bool =
    Set(MapOne).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(MapOne, TwoItems, BlockBody, AsyncArrow, Spread).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
