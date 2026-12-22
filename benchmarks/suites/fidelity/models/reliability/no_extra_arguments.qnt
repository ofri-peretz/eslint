// Model of eslint-plugin-reliability/no-extra-arguments.
// Written from docs/rules/no-extra-arguments.md: calling a local function (a declaration or a `const`
// function or arrow that is never reassigned) with more arguments than it has parameters is reported;
// the extras are silently ignored. Not reported: a matching count, a rest parameter, spread arguments
// (the count is unknown), a `let` or reassigned binding, an optional call, a function that reads its
// own `arguments` object (an arrow has none of its own), or an empty function with no parameters (a
// deliberate stub).
module no_extra_arguments {
  type Kind = Decl | ConstArrow | ConstFnExpr | LetArrow | ReassignedDecl
  type Params = EmptyStub | Zero | Two | RestAfterOne | ReadsArguments
  type Args = Exact | Extra | Spread
  type Call = Plain | Optional

  pure def reports(k: Kind, p: Params, a: Args, c: Call): bool =
    Set(Decl, ConstArrow, ConstFnExpr).contains(k) and c == Plain and a == Extra and
    p != EmptyStub and p != RestAfterOne and not(p == ReadsArguments and k != ConstArrow)

  var kind: Kind
  var params: Params
  var args: Args
  var call: Call
  var verdict: bool

  action step = {
    nondet k = Set(Decl, ConstArrow, ConstFnExpr, LetArrow, ReassignedDecl).oneOf()
    nondet p = Set(EmptyStub, Zero, Two, RestAfterOne, ReadsArguments).oneOf()
    nondet a = Set(Exact, Extra, Spread).oneOf()
    nondet c = Set(Plain, Optional).oneOf()
    all { kind' = k, params' = p, args' = a, call' = c, verdict' = reports(k, p, a, c) }
  }

  action init = step
}
