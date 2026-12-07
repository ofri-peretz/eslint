// Model of eslint-plugin-maintainability/prefer-merged-if.
// Written from docs/rules/prefer-merged-if.md: an `if` with no `else` whose whole body is
// another `if` with no `else` is one condition, `a && b`. Reported: that pair, whether the
// outer body is braced or not, the inner body braced or not, at the top level or as the body
// of an `else if`. Not reported: either `if` has an `else`, or the outer block holds another
// statement besides the inner `if`.
module prefer_merged_if {
  type OuterElse = NoElse | WithElse
  type OuterBody = Braced | Bare | BracedWithExtra
  type InnerElse = InnerNoElse | InnerWithElse
  type InnerBody = InnerBraced | InnerBare
  type Context = Top | ElseIf

  pure def reports(oe: OuterElse, ob: OuterBody, ie: InnerElse): bool =
    oe == NoElse and ie == InnerNoElse and Set(Braced, Bare).contains(ob)

  var outerElse: OuterElse
  var outerBody: OuterBody
  var innerElse: InnerElse
  var innerBody: InnerBody
  var context: Context
  var verdict: bool

  action step = {
    nondet oe = Set(NoElse, WithElse).oneOf()
    nondet ob = Set(Braced, Bare, BracedWithExtra).oneOf()
    nondet ie = Set(InnerNoElse, InnerWithElse).oneOf()
    nondet ib = Set(InnerBraced, InnerBare).oneOf()
    nondet c = Set(Top, ElseIf).oneOf()
    all {
      outerElse' = oe, outerBody' = ob, innerElse' = ie, innerBody' = ib, context' = c,
      verdict' = reports(oe, ob, ie),
    }
  }

  action init = step
}
