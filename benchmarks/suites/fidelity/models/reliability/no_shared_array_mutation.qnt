// Model of eslint-plugin-reliability/no-shared-array-mutation.
// Written from docs/rules/no-shared-array-mutation.md: `sort()` and `reverse()` change the array in place.
// When the result is used and the array is one the function does not own (a parameter, a module constant),
// the caller's data changes. A bare statement or `void` states in-place intent. A copy, a slice and an array
// built in the same function are owned. A receiver not proven to be an array is not reported.
module no_shared_array_mutation {
  type Recv = Param | ModuleConst | Spread | Slice | Local | Unknown
  type Method = sort | reverse
  type Use = Result | Statement | Void

  pure def reports(recv: Recv, method: Method, use: Use): bool =
    Set(Param, ModuleConst).contains(recv) and use == Result

  var recv: Recv
  var method: Method
  var use: Use
  var verdict: bool

  action step = {
    nondet recv0 = Set(Param, ModuleConst, Spread, Slice, Local, Unknown).oneOf()
    nondet method0 = Set(sort, reverse).oneOf()
    nondet use0 = Set(Result, Statement, Void).oneOf()
    all { recv' = recv0, method' = method0, use' = use0, verdict' = reports(recv0, method0, use0) }
  }

  action init = step
}
