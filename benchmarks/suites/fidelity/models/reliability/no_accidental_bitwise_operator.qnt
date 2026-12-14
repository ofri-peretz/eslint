// Model of eslint-plugin-reliability/no-accidental-bitwise-operator.
// Written from docs/rules/no-accidental-bitwise-operator.md: `x & x.p` (a member of the left identifier) is
// reported, and `x | r` / `x |= r` where `r` can never be a number: an object, array, class, template,
// function, string or boolean literal. Not reported: `&` with any other right side, a numeric or
// identifier fallback, or another operator.
module no_accidental_bitwise_operator {
  type Op = BitAnd | BitOr | OrAssign | BitXor
  type Right = OwnMember | OtherMember | ObjLit | ArrLit | StrLit | BoolLit | TplLit | ArrowFn | NumLit | Ident

  pure def reports(op: Op, right: Right): bool =
    (op == BitAnd and right == OwnMember) or (Set(BitOr, OrAssign).contains(op) and Set(ObjLit, ArrLit, StrLit, BoolLit, TplLit, ArrowFn).contains(right))

  var op: Op
  var right: Right
  var verdict: bool

  action step = {
    nondet op0 = Set(BitAnd, BitOr, OrAssign, BitXor).oneOf()
    nondet right0 = Set(OwnMember, OtherMember, ObjLit, ArrLit, StrLit, BoolLit, TplLit, ArrowFn, NumLit, Ident).oneOf()
    all { op' = op0, right' = right0, verdict' = reports(op0, right0) }
  }

  action init = step
}
