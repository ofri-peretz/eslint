// Model of eslint-plugin-maintainability/no-useless-template-literals.
// Written from docs/rules/no-useless-template-literals.md.
module no_useless_template_literals {
  type Shape = Str | Num | Null | Ident | Plain | Tagged

  pure def reports(s: Shape): bool = Set(Str, Num, Null).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Str, Num, Null, Ident, Plain, Tagged).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
