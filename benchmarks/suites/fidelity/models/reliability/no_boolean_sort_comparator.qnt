// Model of eslint-plugin-reliability/no-boolean-sort-comparator.
// Written from docs/rules/no-boolean-sort-comparator.md: `sort` / `toSorted` called with a
// comparator that returns a boolean is reported: a comparison, a negation, `Boolean(...)`, a
// block with one boolean `return`, a function typed `: boolean`, a boolean global or static such
// as `isFinite` or `Number.isNaN`, or a `const` bound to one of those. Not reported: a numeric
// comparator, an async one, another method, or a receiver known not to be an array (an object
// literal, `new Set()`, a binding typed `Set<…>`). Typed arrays are arrays.
module no_boolean_sort_comparator {
  type Method = Sort | ToSorted | MapMethod
  type Form = Comparison | Subtraction | Negation | Ternary | BooleanCall | StaticNaN |
    GlobalIsFinite | TypedBoolean | NamedBoolean | NamedNumber | BlockReturn | AsyncComparison
  type Receiver = ArrayLiteral | Untyped | ObjectLiteral | NewSet | TypedSet | TypedArray

  pure def booleanForm(f: Form): bool =
    Set(Comparison, Negation, BooleanCall, StaticNaN, GlobalIsFinite, TypedBoolean,
      NamedBoolean, BlockReturn).contains(f)

  pure def reports(m: Method, f: Form, r: Receiver): bool =
    m != MapMethod and booleanForm(f) and Set(ArrayLiteral, Untyped, TypedArray).contains(r)

  var method: Method
  var form: Form
  var receiver: Receiver
  var verdict: bool

  action step = {
    nondet m = Set(Sort, ToSorted, MapMethod).oneOf()
    nondet f = Set(Comparison, Subtraction, Negation, Ternary, BooleanCall, StaticNaN,
      GlobalIsFinite, TypedBoolean, NamedBoolean, NamedNumber, BlockReturn, AsyncComparison).oneOf()
    nondet r = Set(ArrayLiteral, Untyped, ObjectLiteral, NewSet, TypedSet, TypedArray).oneOf()
    all { method' = m, form' = f, receiver' = r, verdict' = reports(m, f, r) }
  }

  action init = step
}
