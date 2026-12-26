// Model of eslint-plugin-reliability/no-redundant-truthiness-check.
// Inside a branch of a condition that tested `x`, testing `x` again as a condition
// cannot change the outcome. Reported only when the answer is certain: the
// enclosing condition decides `x` for that branch, the repeat is used as a
// condition (not as a value, not as a member access), and `x` is not assigned in
// the branch. `x && y` decides `x` only in the then-branch; `x || y` only in the
// else-branch.
module no_redundant_truthiness_check {
  type Outer = OuterIf | IfNotX | IfXAndY | IfXOrY | IfY
  type Branch = Then | Else
  type Inner = IfX | NotXArgument | OrLeft | ValueRight | MemberAccess
  type Write = None | InBranch | AfterBranch

  pure def decides(o: Outer, b: Branch): bool =
    match o {
      | OuterIf => true
      | IfNotX => true
      | IfXAndY => b == Then
      | IfXOrY => b == Else
      | IfY => false
    }

  pure def isCondition(i: Inner): bool =
    Set(IfX, NotXArgument, OrLeft).contains(i)

  pure def reports(o: Outer, b: Branch, i: Inner, w: Write): bool =
    decides(o, b) and isCondition(i) and w != InBranch

  var outer: Outer
  var branch: Branch
  var inner: Inner
  var write: Write
  var verdict: bool

  action step = {
    nondet o = Set(OuterIf, IfNotX, IfXAndY, IfXOrY, IfY).oneOf()
    nondet b = Set(Then, Else).oneOf()
    nondet i = Set(IfX, NotXArgument, OrLeft, ValueRight, MemberAccess).oneOf()
    nondet w = Set(None, InBranch, AfterBranch).oneOf()
    all { outer' = o, branch' = b, inner' = i, write' = w, verdict' = reports(o, b, i, w) }
  }

  action init = step
}
