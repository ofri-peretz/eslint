// Model of eslint-plugin-reliability/no-invalid-url-protocol-comparison.
// `URL#protocol` always ends in a colon.
module no_invalid_url_protocol_comparison {
  type Input = NoColon | Location | Bracket | Colon | UnknownObject

  pure def reports(i: Input): bool = Set(NoColon, Location, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(NoColon, Location, Bracket, Colon, UnknownObject).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
