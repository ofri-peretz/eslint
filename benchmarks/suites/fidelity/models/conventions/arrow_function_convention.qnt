// Model of eslint-plugin-conventions/arrow-function-convention.
// Arrow functions use parentheses around a single parameter and braces around the body, as configured.
module arrow_function_convention {
  type Param = Paren | Bare
  type Body = Expr | BlockReturn | BlockMulti
  type Opt = Default | Parens | Braces | Both

  pure def reports(param: Param, body: Body, opt: Opt): bool =
    val parenBad = (param == Paren and (opt == Default or opt == Braces)) or (param == Bare and (opt == Parens or opt == Both))
    val braceBad = (body == Expr and (opt == Braces or opt == Both)) or (body == BlockReturn and (opt == Default or opt == Parens))
    parenBad or braceBad

  var param: Param
  var body: Body
  var opt: Opt
  var verdict: bool

  action step = {
    nondet x_param = Set(Paren, Bare).oneOf()
    nondet x_body = Set(Expr, BlockReturn, BlockMulti).oneOf()
    nondet x_opt = Set(Default, Parens, Braces, Both).oneOf()
    all { param' = x_param, body' = x_body, opt' = x_opt, verdict' = reports(x_param, x_body, x_opt) }
  }

  action init = step
}
