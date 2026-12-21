// Model of eslint-plugin-conventions/call-argument-line.
// The opening parenthesis of a call starts on the line where the callee ends.
module call_argument_line {
  type Call = Same | Break | ArgsBelow | NewBreak | NewSame

  pure def reports(call: Call): bool =
    Set(Break, NewBreak).contains(call)

  var call: Call
  var verdict: bool

  action step = {
    nondet x_call = Set(Same, Break, ArgsBelow, NewBreak, NewSame).oneOf()
    all { call' = x_call, verdict' = reports(x_call) }
  }

  action init = step
}
