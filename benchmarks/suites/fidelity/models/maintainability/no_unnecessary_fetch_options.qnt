// Model of eslint-plugin-maintainability/no-unnecessary-fetch-options.
// Written from docs/rules/no-unnecessary-fetch-options.md: An options object passed to fetch for a plain URL that is empty, or that repeats a default value such as method GET, adds nothing. A Request object, a spread, or a non-default option is left alone.
module no_unnecessary_fetch_options {
  type Scenario = DefaultMethod | EmptyOptions | TemplateUrlDefault | NonDefault | RequestObject | SpreadOptions

  pure def reports(c: Scenario): bool =
    Set(DefaultMethod, EmptyOptions, TemplateUrlDefault).contains(c)

  var scenario: Scenario
  var verdict: bool

  action step = {
    nondet c = Set(DefaultMethod, EmptyOptions, TemplateUrlDefault, NonDefault, RequestObject, SpreadOptions).oneOf()
    all { scenario' = c, verdict' = reports(c) }
  }

  action init = step
}
