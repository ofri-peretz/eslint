// Model of eslint-plugin-reliability/no-invalid-dom-token.
// A DOMTokenList token cannot be empty or contain whitespace.
module no_invalid_dom_token {
  type Input = Empty | Space | Bracket | Valid | OtherSet

  pure def reports(i: Input): bool = Set(Empty, Space, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Empty, Space, Bracket, Valid, OtherSet).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
