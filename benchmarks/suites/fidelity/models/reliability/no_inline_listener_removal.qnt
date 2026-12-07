// Model of eslint-plugin-reliability/no-inline-listener-removal.
// Written from docs/rules/no-inline-listener-removal.md: removeEventListener given a function
// created in the call itself removes nothing, because that function was never added.
// Reported: an arrow, a function expression or a `.bind(...)` result (either spelling of bind)
// passed to removeEventListener (either spelling), on any receiver. Not reported: the same
// listener passed to addEventListener, a listener passed by name or as a member, a call that
// returns a listener.
module no_inline_listener_removal {
  type Method = Remove | Add
  type Spelling = Dot | Bracket
  type Receiver = Ident | Member
  type Listener = Arrow | FnExpr | Bind | BindBracket | Named | MemberRef | Factory

  pure def reports(m: Method, l: Listener): bool =
    m == Remove and Set(Arrow, FnExpr, Bind, BindBracket).contains(l)

  var method: Method
  var spelling: Spelling
  var receiver: Receiver
  var listener: Listener
  var verdict: bool

  action step = {
    nondet m = Set(Remove, Add).oneOf()
    nondet s = Set(Dot, Bracket).oneOf()
    nondet r = Set(Ident, Member).oneOf()
    nondet l = Set(Arrow, FnExpr, Bind, BindBracket, Named, MemberRef, Factory).oneOf()
    all {
      method' = m, spelling' = s, receiver' = r, listener' = l,
      verdict' = reports(m, l),
    }
  }

  action init = step
}
