// Model of eslint-plugin-modernization/prefer-block-statement-over-iife.
// Written from docs/rules/prefer-block-statement-over-iife.md: Prefer a block statement over an immediately invoked function expression that only scopes variables.
module prefer_block_statement_over_iife {
  type Shape = ArrowIife | FunctionIife | ReturnIife | VarIife | AsyncIife | ArgIife | ThisFunction

  pure def reports(s: Shape): bool =
    Set(ArrowIife, FunctionIife).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ArrowIife, FunctionIife, ReturnIife, VarIife, AsyncIife, ArgIife, ThisFunction).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
