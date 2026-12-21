// Model of eslint-plugin-conventions/id-match.
// Every declared identifier matches a format (letters, digits and $, not starting with a digit or _, by default).
module id_match {
  type Name = Camel | Snake | Underscore | Dollar
  type Kind = Const | Func | Klass

  pure def reports(name: Name, kind: Kind): bool =
    Set(Snake, Underscore).contains(name)

  var name: Name
  var kind: Kind
  var verdict: bool

  action step = {
    nondet x_name = Set(Camel, Snake, Underscore, Dollar).oneOf()
    nondet x_kind = Set(Const, Func, Klass).oneOf()
    all { name' = x_name, kind' = x_kind, verdict' = reports(x_name, x_kind) }
  }

  action init = step
}
