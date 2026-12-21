// Model of eslint-plugin-maintainability/no-nested-template-literals.
// Written from docs/rules/no-nested-template-literals.md: a template with substitutions inside another template is reported, unless it is on its own lines or has none.
module no_nested_template_literals {
  type Shape = Plain | InnerNoSubstitution | InnerOnOwnLines | Nested | InCall

  pure def reports(s: Shape): bool = Set(Nested, InCall).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Plain, InnerNoSubstitution, InnerOnOwnLines, Nested, InCall).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
