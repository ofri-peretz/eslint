// Model of eslint-plugin-conventions/no-empty-link-text.
// A Markdown link (inline or reference) with nothing to read is reported: empty,
// spaces, &nbsp;, a blank code span, only images with blank alt. HTML: silent.
module no_empty_link_text {
  type Label = Empty | Spaces | Nbsp | BlankCode | ImageNoAlt | ImageBlankAlt | TwoBlankImages | ImageAlt | Words | Code | Bold | Html | ImageThenWords
  type Form = Inline | Reference | Image

  pure def reports(label: Label, form: Form): bool =
    and {
      form != Image,
      Set(Empty, Spaces, Nbsp, BlankCode, ImageNoAlt, ImageBlankAlt, TwoBlankImages).contains(label),
    }

  var label: Label
  var form: Form
  var verdict: bool

  action step = {
    nondet label0 = Set(Empty, Spaces, Nbsp, BlankCode, ImageNoAlt, ImageBlankAlt, TwoBlankImages, ImageAlt, Words, Code, Bold, Html, ImageThenWords).oneOf()
    nondet form0 = Set(Inline, Reference, Image).oneOf()
    all { label' = label0, form' = form0, verdict' = reports(label0, form0) }
  }

  action init = step
}
