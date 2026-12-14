// Model of eslint-plugin-browser-security/require-css-escape (CWE-74).
// A selector built from a template or `+` chain must wrap every dynamic part
// in CSS.escape(). Reported on querySelector, querySelectorAll, matches and
// closest only. A static selector, a plain variable (built elsewhere) and an
// all-escaped template are fine; any raw dynamic part is reported.
module require_css_escape {
  type Arg = Static | TemplateRaw | TemplateEscaped | TemplateMixed | ConcatRaw | ConcatEscaped | Variable | NoExpressionTemplate
  type Method = QuerySelector | QuerySelectorAll | Matches | Closest | GetAttribute | PlainFunction

  pure def raw(a: Arg): bool =
    a == TemplateRaw or a == TemplateMixed or a == ConcatRaw

  pure def selectorMethod(m: Method): bool =
    m == QuerySelector or m == QuerySelectorAll or m == Matches or m == Closest

  var a: Arg
  var m: Method
  var verdict: bool

  action step = {
    nondet aa = Set(Static, TemplateRaw, TemplateEscaped, TemplateMixed, ConcatRaw, ConcatEscaped, Variable, NoExpressionTemplate).oneOf()
    nondet mm = Set(QuerySelector, QuerySelectorAll, Matches, Closest, GetAttribute, PlainFunction).oneOf()
    all { a' = aa, m' = mm, verdict' = (raw(aa) and selectorMethod(mm)) }
  }

  action init = step
}
