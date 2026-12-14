// Model of eslint-plugin-reliability/no-void-result-use.
// Written from docs/rules/no-void-result-use.md: using the result of a call to a local function that
// never returns a value (a block body with no `return <value>`, nested functions aside) is reported,
// since the result is always `undefined`. Consumers: a variable initialiser or cast of it, an
// argument, a condition, a member object, a binary or logical operand, a switch discriminant, a `for` or `do-while` test. A branch of `ok && f()` or `ok ? f() : 0` passes its value through, so as a statement it is not reported. Not reported: calling it as
// a statement, forwarding it with `return f()`, async or generator functions, expression-bodied
// arrows, functions that return a value, or an optional call.
module no_void_result_use {
  type Kind = VoidDecl | BareReturn | ReturnInNested | ReturnsValue | Async | Generator | ExprArrow
  type Use = Assigned | AssignedCast | Arg | Cond | Member | Binary | Forward | Statement | Guard | Ternary | Switch | For | DoWhile
  type Call = Plain | Optional

  pure def reports(k: Kind, u: Use, c: Call): bool =
    Set(VoidDecl, BareReturn, ReturnInNested).contains(k) and c == Plain and
    Set(Assigned, AssignedCast, Arg, Cond, Member, Binary, Switch, For, DoWhile).contains(u)

  var kind: Kind
  var use: Use
  var call: Call
  var verdict: bool

  action step = {
    nondet k = Set(VoidDecl, BareReturn, ReturnInNested, ReturnsValue, Async, Generator, ExprArrow).oneOf()
    nondet u = Set(Assigned, AssignedCast, Arg, Cond, Member, Binary, Forward, Statement, Guard, Ternary, Switch, For, DoWhile).oneOf()
    nondet c = Set(Plain, Optional).oneOf()
    all { kind' = k, use' = u, call' = c, verdict' = reports(k, u, c) }
  }

  action init = step
}
