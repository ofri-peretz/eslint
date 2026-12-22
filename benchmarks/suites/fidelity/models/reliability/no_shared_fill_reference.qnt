// Model of eslint-plugin-reliability/no-shared-fill-reference.
// Written from docs/rules/no-shared-fill-reference.md: `.fill(value)` on an array, where value is
// a fresh reference (an object or array literal, `new X()` other than `RegExp`, a class
// expression, or a `const` bound to one), is reported: every slot holds the same object. Not
// reported: primitives, functions, regexes, an unknown value, a reassigned `let`, an optional
// call, or a receiver known not to be an array (a typed array, a binding typed with a non-array
// type, a call whose declared return type is not an array, `Buffer.alloc()`, `new Uint8Array()`
// in place, an object literal), and an array passed to the `fill` of an imported value.
module no_shared_fill_reference {
  type Value = NumberValue | StringValue | ArrowValue | RegexLiteral | NewRegExp | ObjectLiteral |
    ArrayLiteral | NewMap | ClassValue | ConstObject | LetReassigned | Unknown
  type Receiver = NewArray | ArrayCall | ConstNewArray | ArrayParam | UntypedCall |
    TypedArrayConst | ShapeParam | MapReturn | BufferAlloc | InlineTyped | OwnObject | Imported
  type Call = Plain | Optional

  pure def reference(v: Value): bool =
    Set(ObjectLiteral, ArrayLiteral, NewMap, ClassValue, ConstObject).contains(v)

  pure def arrayReceiver(r: Receiver): bool =
    Set(NewArray, ArrayCall, ConstNewArray, ArrayParam, UntypedCall).contains(r)

  pure def reports(v: Value, r: Receiver, c: Call): bool =
    c == Plain and reference(v) and
    (arrayReceiver(r) or (r == Imported and v != ArrayLiteral))

  var value: Value
  var receiver: Receiver
  var call: Call
  var verdict: bool

  action step = {
    nondet v = Set(NumberValue, StringValue, ArrowValue, RegexLiteral, NewRegExp, ObjectLiteral,
      ArrayLiteral, NewMap, ClassValue, ConstObject, LetReassigned, Unknown).oneOf()
    nondet r = Set(NewArray, ArrayCall, ConstNewArray, ArrayParam, UntypedCall, TypedArrayConst,
      ShapeParam, MapReturn, BufferAlloc, InlineTyped, OwnObject, Imported).oneOf()
    nondet c = Set(Plain, Optional).oneOf()
    all { value' = v, receiver' = r, call' = c, verdict' = reports(v, r, c) }
  }

  action init = step
}
