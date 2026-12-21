// Model of eslint-plugin-maintainability/no-intermediate-array-in-for-of.
// Written from docs/rules/no-intermediate-array-in-for-of.md: `for (const x of xs.map(f))` builds a whole array and then walks it once. Apply the callback, or a `continue` guard, inside the loop body instead. The rule reports `.map(cb)` and `.filter(cb)` in the header of `for…of` and `for await…of`. A receiver that is an iterator (`set.values()`, `map.entries()`, ...) is skipped, since iterator helpers are lazy.
module no_intermediate_array_in_for_of {
  type Scenario = MapInHeader | FilterInHeader | PlainArray | SliceInHeader | LazyHelper

  pure def reports(c: Scenario): bool =
    Set(MapInHeader, FilterInHeader).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(MapInHeader, FilterInHeader, PlainArray, SliceInHeader, LazyHelper).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
