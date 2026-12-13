// Model of eslint-plugin-reliability/no-empty-collection-read.
// Written from docs/rules/no-empty-collection-read.md: a local collection created empty and
// never given anything can only return nothing when read. Reported: a read of an array or Map
// that is empty at creation and is only ever read. Not reported: one created with values, a
// value from a call, one that is filled, handed to another function or stored into by index.
module no_empty_collection_read {
  type Init = EmptyArray | FilledArray | EmptyMap | CallResult
  type Use = ReadOnly | FillThenRead | PassThenRead | IndexStoreThenRead

  pure def reports(i: Init, u: Use): bool =
    Set(EmptyArray, EmptyMap).contains(i) and u == ReadOnly

  var made: Init
  var use: Use
  var verdict: bool

  action step = {
    nondet i = Set(EmptyArray, FilledArray, EmptyMap, CallResult).oneOf()
    nondet u = Set(ReadOnly, FillThenRead, PassThenRead, IndexStoreThenRead).oneOf()
    all { made' = i, use' = u, verdict' = reports(i, u) }
  }

  action init = step
}
