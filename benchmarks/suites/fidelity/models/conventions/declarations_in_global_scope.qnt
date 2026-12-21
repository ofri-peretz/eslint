// Model of eslint-plugin-conventions/declarations-in-global-scope.
// In a script, a function or var declaration at the top level becomes a global.
module declarations_in_global_scope {
  type Decl = Func | Var | Let | Const | Klass | InnerVar

  pure def reports(decl: Decl): bool =
    Set(Func, Var).contains(decl)

  var decl: Decl
  var verdict: bool

  action step = {
    nondet x_decl = Set(Func, Var, Let, Const, Klass, InnerVar).oneOf()
    all { decl' = x_decl, verdict' = reports(x_decl) }
  }

  action init = step
}
