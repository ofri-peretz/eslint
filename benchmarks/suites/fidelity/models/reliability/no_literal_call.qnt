// Model of eslint-plugin-reliability/no-literal-call.
// Written from docs/rules/no-literal-call.md: a call whose callee is a literal (number, string,
// regexp, null, boolean) or a template literal throws a TypeError and is reported, plain or
// optional (`5?.()`). Not reported: any other callee (identifier, member, function expression,
// tagged template), or `new <literal>()`, which is a NewExpression, not a call.
module no_literal_call {
  type Callee = NumLit | StrLit | TplLit | RegexLit | NullLit | BoolLit | Ident | Member | Iife | Tagged
  type Form = Plain | Optional | Constructed

  pure def isLiteral(c: Callee): bool =
    Set(NumLit, StrLit, TplLit, RegexLit, NullLit, BoolLit).contains(c)

  pure def reports(c: Callee, f: Form): bool = isLiteral(c) and f != Constructed

  var callee: Callee
  var form: Form
  var verdict: bool

  action step = {
    nondet c = Set(NumLit, StrLit, TplLit, RegexLit, NullLit, BoolLit, Ident, Member, Iife, Tagged).oneOf()
    nondet f = Set(Plain, Optional, Constructed).oneOf()
    all { callee' = c, form' = f, verdict' = reports(c, f) }
  }

  action init = step
}
