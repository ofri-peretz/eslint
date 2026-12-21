// Model of eslint-plugin-conventions/function-name.
// Function names follow a naming format (camelCase by default), wherever a function is declared.
module function_name {
  type Name = Camel | Pascal | Snake
  type Site = Decl | VarArrow | Method | Prop

  pure def reports(name: Name, site: Site): bool =
    name != Camel

  var name: Name
  var site: Site
  var verdict: bool

  action step = {
    nondet n_name = Set(Camel, Pascal, Snake).oneOf()
    nondet s_site = Set(Decl, VarArrow, Method, Prop).oneOf()
    all { name' = n_name, site' = s_site, verdict' = reports(n_name, s_site) }
  }

  action init = step
}
