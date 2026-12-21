// Model of eslint-plugin-conventions/elseif-without-else.
// An if / else if chain ends in an else, so every case is handled on purpose.
module elseif_without_else {
  type Chain = IfOnly | IfElse | ElseIf | ElseIfElse | TwoElseIf | ElseBlockIf

  pure def reports(chain: Chain): bool =
    Set(ElseIf, TwoElseIf).contains(chain)

  var chain: Chain
  var verdict: bool

  action step = {
    nondet x_chain = Set(IfOnly, IfElse, ElseIf, ElseIfElse, TwoElseIf, ElseBlockIf).oneOf()
    all { chain' = x_chain, verdict' = reports(x_chain) }
  }

  action init = step
}
