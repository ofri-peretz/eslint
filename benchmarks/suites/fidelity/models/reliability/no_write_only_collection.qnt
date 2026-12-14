// Model of eslint-plugin-reliability/no-write-only-collection.
// Written from docs/rules/no-write-only-collection.md: a local collection that is only ever
// filled (push, set, add, an element store) and never read, returned or passed on is dead
// weight. Reported: a local array or Map filled by whole statements and nothing else. Not
// reported: a value from a call (not known to be a collection), a collection that is read,
// returned or passed to another function, one that is never filled.
module no_write_only_collection {
  type Init = ArrayLiteral | NewMap | CallResult
  type Use = FillOnly | FillThenReturn | FillThenRead | FillThenPass | NeverFilled

  pure def reports(i: Init, u: Use): bool =
    Set(ArrayLiteral, NewMap).contains(i) and u == FillOnly

  var made: Init
  var use: Use
  var verdict: bool

  action step = {
    nondet i = Set(ArrayLiteral, NewMap, CallResult).oneOf()
    nondet u = Set(FillOnly, FillThenReturn, FillThenRead, FillThenPass, NeverFilled).oneOf()
    all { made' = i, use' = u, verdict' = reports(i, u) }
  }

  action init = step
}
