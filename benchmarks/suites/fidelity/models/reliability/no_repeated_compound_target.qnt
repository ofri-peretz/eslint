// Model of eslint-plugin-reliability/no-repeated-compound-target.
// Written from docs/rules/no-repeated-compound-target.md: `a += a + b` applies the target
// twice. Reported: a compound arithmetic or bitwise assignment whose right side uses the same
// operator with the target as its left operand, or as its right operand when the operator is
// commutative. The same reference may be spelled `o.x` or `o["x"]`, and a TypeScript
// assertion (`a as T`, `a!`) does not change it. Not reported: logical assignment, another
// operator, no repeat, or a different reference (`o[k]` is not `o["k"]`).
module no_repeated_compound_target {
  type Op = Add | Sub | Mul | Shl | LogicalOr
  type Inner = SameOp | OtherOp
  type Pos = TargetLeft | TargetRight | NoTarget
  type Ref = Ident | DotVsIndex | VarVsLiteralIndex
  type Wrap = Plain | Asserted | NonNull

  pure def reports(o: Op, i: Inner, p: Pos, r: Ref): bool =
    o != LogicalOr and i == SameOp and r != VarVsLiteralIndex and
      (p == TargetLeft or (p == TargetRight and Set(Add, Mul).contains(o)))

  var op: Op
  var inner: Inner
  var pos: Pos
  var ref: Ref
  var wrap: Wrap
  var verdict: bool

  action step = {
    nondet o = Set(Add, Sub, Mul, Shl, LogicalOr).oneOf()
    nondet i = Set(SameOp, OtherOp).oneOf()
    nondet p = Set(TargetLeft, TargetRight, NoTarget).oneOf()
    nondet r = Set(Ident, DotVsIndex, VarVsLiteralIndex).oneOf()
    nondet w = Set(Plain, Asserted, NonNull).oneOf()
    all {
      op' = o, inner' = i, pos' = p, ref' = r, wrap' = w,
      verdict' = reports(o, i, p, r),
    }
  }

  action init = step
}
