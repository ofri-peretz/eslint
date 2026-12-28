// Model of eslint-plugin-reliability/no-blob-to-file.
// A File built from one Blob only to be handed where a Blob is taken is waste.
module no_blob_to_file {
  type Input = ObjectUrl | Bracket | Returned | NameRead | ManyParts

  pure def reports(i: Input): bool = Set(ObjectUrl, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(ObjectUrl, Bracket, Returned, NameRead, ManyParts).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
