// Model of eslint-plugin-reliability/no-finally-callback-return.
// Written from docs/rules/no-finally-callback-return.md: a `return` of a plain value (literal, object, template,
// arithmetic) inside an inline block-body `.finally()` callback is reported, since the value is discarded. Not
// reported: a bare `return;`, a returned call or variable (a returned promise delays settling), a return inside
// a nested function, an expression-bodied arrow, a named reference, or `.then()`.
module no_finally_callback_return {
  type Value = VNum | VObj | VStr | VBare | VCall | VIdent | VNone | VNested
  type Form = ArrowBlock | FnExpr | ArrowExpr | NamedRef
  type Method = Finally | Then

  pure def reports(value: Value, form: Form, method: Method): bool =
    method == Finally and Set(ArrowBlock, FnExpr).contains(form) and Set(VNum, VObj, VStr).contains(value)

  var value: Value
  var form: Form
  var method: Method
  var verdict: bool

  action step = {
    nondet value0 = Set(VNum, VObj, VStr, VBare, VCall, VIdent, VNone, VNested).oneOf()
    nondet form0 = Set(ArrowBlock, FnExpr, ArrowExpr, NamedRef).oneOf()
    nondet method0 = Set(Finally, Then).oneOf()
    all { value' = value0, form' = form0, method' = method0, verdict' = reports(value0, form0, method0) }
  }

  action init = step
}
