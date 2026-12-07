// Model of eslint-plugin-conventions/no-blanket-eslint-disable.
// Written from docs/rules/no-blanket-eslint-disable.md: an `eslint-disable`,
// `eslint-disable-line` or `eslint-disable-next-line` directive that names no rule is
// reported, with or without a `--` reason, in a line or block comment. Not reported: a
// directive that names one or more rules, `eslint-enable`, and prose that mentions the
// directive anywhere but at the start of a comment.
module no_blanket_eslint_disable {
  type Directive = Disable | DisableLine | DisableNextLine | Enable
  type Rules = NoRule | OneRule | TwoRules | NoRuleWithReason | OneRuleWithReason
  type Placement = AtStart | InProse
  type Style = LineComment | BlockComment

  pure def reports(d: Directive, r: Rules, p: Placement): bool =
    d != Enable and p == AtStart and Set(NoRule, NoRuleWithReason).contains(r)

  var directive: Directive
  var rules: Rules
  var placement: Placement
  var style: Style
  var verdict: bool

  action step = {
    nondet d = Set(Disable, DisableLine, DisableNextLine, Enable).oneOf()
    nondet r = Set(NoRule, OneRule, TwoRules, NoRuleWithReason, OneRuleWithReason).oneOf()
    nondet p = Set(AtStart, InProse).oneOf()
    // ESLint reads a file-wide `eslint-disable` / `eslint-enable` only from a block comment.
    nondet st = (if (Set(Disable, Enable).contains(d)) Set(BlockComment)
                 else Set(LineComment, BlockComment)).oneOf()
    all {
      directive' = d, rules' = r, placement' = p, style' = st,
      verdict' = reports(d, r, p),
    }
  }

  action init = step
}
