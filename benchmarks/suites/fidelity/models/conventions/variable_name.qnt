// Model of eslint-plugin-conventions/variable-name.
// Variables and parameters inside functions follow a naming format (letters, digits, $ and a leading _ by default).
// Top-level declarations are out of scope: they belong to id-match.
module variable_name {
  type Name = Camel | Snake | Dollar
  type Site = Param | Local | TopLevel

  pure def reports(name: Name, site: Site): bool =
    name == Snake and site != TopLevel

  var name: Name
  var site: Site
  var verdict: bool

  action step = {
    nondet x_name = Set(Camel, Snake, Dollar).oneOf()
    nondet x_site = Set(Param, Local, TopLevel).oneOf()
    all { name' = x_name, site' = x_site, verdict' = reports(x_name, x_site) }
  }

  action init = step
}
