// Model of eslint-plugin-reliability/no-combinable-comparison.
// Written from docs/rules/no-combinable-comparison.md: `l1 || l2` / `l1 && l2` of two comparisons of the
// same operands is reported when one operator expresses it: `=== || <`, `=== || >`, `< || >`, `<= && >=`,
// `<= && !==`, `>= && !==`, in either order, with the second operands swapped or not. Not reported: `??`,
// other operator pairs, different operands, or call operands.
module no_combinable_comparison {
  type Logic = Or | And | Nullish
  type Cmp = Eq | Ne | Lt | Le | Gt | Ge
  type Operands = SameIds | SameMembers | Swapped | Different | Calls

  pure def flip(c: Cmp): Cmp =
    if (c == Lt) Gt else if (c == Gt) Lt else if (c == Le) Ge else if (c == Ge) Le else c

  pure def pair(a: Cmp, b: Cmp, x: Cmp, y: Cmp): bool = (a == x and b == y) or (a == y and b == x)

  pure def reducible(l: Logic, a: Cmp, b: Cmp): bool =
    (l == Or and (pair(a, b, Eq, Lt) or pair(a, b, Eq, Gt) or pair(a, b, Lt, Gt)))
      or (l == And and (pair(a, b, Le, Ge) or pair(a, b, Le, Ne) or pair(a, b, Ge, Ne)))

  pure def reports(logic: Logic, op1: Cmp, op2: Cmp, operands: Operands): bool =
    Set(SameIds, SameMembers, Swapped).contains(operands) and reducible(logic, op1, if (operands == Swapped) flip(op2) else op2)

  var logic: Logic
  var op1: Cmp
  var op2: Cmp
  var operands: Operands
  var verdict: bool

  action step = {
    nondet logic0 = Set(Or, And, Nullish).oneOf()
    nondet op10 = Set(Eq, Ne, Lt, Le, Gt, Ge).oneOf()
    nondet op20 = Set(Eq, Ne, Lt, Le, Gt, Ge).oneOf()
    nondet operands0 = Set(SameIds, SameMembers, Swapped, Different, Calls).oneOf()
    all { logic' = logic0, op1' = op10, op2' = op20, operands' = operands0, verdict' = reports(logic0, op10, op20, operands0) }
  }

  action init = step
}
