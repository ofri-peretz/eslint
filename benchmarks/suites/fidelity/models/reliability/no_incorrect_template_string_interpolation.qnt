// Model of eslint-plugin-reliability/no-incorrect-template-string-interpolation.
// `{name}` in a template, with `name` in scope, is a missing `$`.
module no_incorrect_template_string_interpolation {
  type Input = InScope | Member | NoBinding | Correct | Tagged

  pure def reports(i: Input): bool = Set(InScope, Member).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(InScope, Member, NoBinding, Correct, Tagged).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
