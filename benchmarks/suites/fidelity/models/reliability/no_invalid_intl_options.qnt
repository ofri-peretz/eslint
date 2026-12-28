// Model of eslint-plugin-reliability/no-invalid-intl-options.
// An option value the Intl constructor rejects throws at run time.
module no_invalid_intl_options {
  type Input = BadStyle | NoCurrency | Bracket | Valid | Unknown

  pure def reports(i: Input): bool = Set(BadStyle, NoCurrency, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(BadStyle, NoCurrency, Bracket, Valid, Unknown).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
