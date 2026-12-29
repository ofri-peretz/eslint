// Model of eslint-plugin-react-a11y/no-conflicting-link-text.
// Sibling <a> elements that read the same (aria-labelledby, aria-label, text,
// title; case and spaces ignored) but go elsewhere are reported. http = https, an
// in-page fragment is ignored, #/ routes are not. Links that cannot render
// together, hidden links and links under different parents are not compared.
module no_conflicting_link_text {
  type Text = Same | CaseSpace | Label | Title | Nested | Differ | LabelDiffers | Variable
  type Href = Paths | Identical | Scheme | Fragment | Route | Query
  type Layout = Siblings | Apart | Ternary | Returns | HiddenOne | Mapped

  pure def reports(text: Text, href: Href, layout: Layout): bool =
    and {
      Set(Same, CaseSpace, Label, Title, Nested).contains(text),
      Set(Paths, Route, Query).contains(href),
      Set(Siblings, Mapped).contains(layout),
    }

  var text: Text
  var href: Href
  var layout: Layout
  var verdict: bool

  action step = {
    nondet text0 = Set(Same, CaseSpace, Label, Title, Nested, Differ, LabelDiffers, Variable).oneOf()
    nondet href0 = Set(Paths, Identical, Scheme, Fragment, Route, Query).oneOf()
    nondet layout0 = Set(Siblings, Apart, Ternary, Returns, HiddenOne, Mapped).oneOf()
    all { text' = text0, href' = href0, layout' = layout0, verdict' = reports(text0, href0, layout0) }
  }

  action init = step
}
