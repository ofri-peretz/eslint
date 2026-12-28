// Model of eslint-plugin-reliability/no-collection-bracket-access.
// Bracket access on a Map or Set reads a property, not an entry.
module no_collection_bracket_access {
  type Input = MapRead | SetWrite | Member | Object | Get

  pure def reports(i: Input): bool = Set(MapRead, SetWrite).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(MapRead, SetWrite, Member, Object, Get).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
