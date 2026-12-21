// Model of eslint-plugin-conventions/comment-regex.
// A comment that matches a configured regular expression is reported.
module comment_regex {
  type Opt = Unset | Plain | Insensitive
  type Comment = LineUpper | BlockUpper | LineLower | NoMatch

  pure def reports(opt: Opt, comment: Comment): bool =
    if (opt == Unset) false else if (opt == Plain) Set(LineUpper, BlockUpper).contains(comment) else Set(LineUpper, BlockUpper, LineLower).contains(comment)

  var opt: Opt
  var comment: Comment
  var verdict: bool

  action step = {
    nondet x_opt = Set(Unset, Plain, Insensitive).oneOf()
    nondet x_comment = Set(LineUpper, BlockUpper, LineLower, NoMatch).oneOf()
    all { opt' = x_opt, comment' = x_comment, verdict' = reports(x_opt, x_comment) }
  }

  action init = step
}
