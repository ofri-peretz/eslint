// Model of eslint-plugin-conventions/no-fixme-tag.
// Written from docs/rules/no-fixme-tag.md: Disallow `FIXME` comments.
module no_fixme_tag {
  type Shape = Upper | Lower | Ticket | Embedded | Plain

  pure def reports(s: Shape): bool =
    Set(Upper, Lower, Ticket).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Upper, Lower, Ticket, Embedded, Plain).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
