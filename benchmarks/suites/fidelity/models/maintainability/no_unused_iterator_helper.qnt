// Model of eslint-plugin-maintainability/no-unused-iterator-helper.
// Written from docs/rules/no-unused-iterator-helper.md: a lazy iterator helper whose result is dropped is reported.
module no_unused_iterator_helper {
  type Shape = FromMap | ValuesFilter | EntriesTake | ForEach | Assigned | ArrayMap | Voided

  pure def reports(s: Shape): bool = Set(FromMap, ValuesFilter, EntriesTake).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(FromMap, ValuesFilter, EntriesTake, ForEach, Assigned, ArrayMap, Voided).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
