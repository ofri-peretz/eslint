// Model of eslint-plugin-reliability/no-array-callback-extra-params.
// Written from docs/rules/no-array-callback-extra-params.md: an array method passes (value, index, array).
// A function passed by reference whose optional second parameter is not a number reads the index as that
// parameter: `parseInt` as the radix, `label(x, prefix = '')` as the prefix. Reported on a proven array
// only. A wrapper arrow, `Number`, a numeric default and a required second parameter are fine.
module no_array_callback_extra_params {
  type Recv = Literal | Param | Unknown
  type Cb = ParseInt | NumberParseInt | NumberCtor | ArrowWrap | OptionalString | OptionalNumber | Required
  type Method = MapCall | SomeCall

  pure def reports(recv: Recv, cb: Cb, method: Method): bool =
    recv != Unknown and Set(ParseInt, NumberParseInt, OptionalString).contains(cb)

  var recv: Recv
  var cb: Cb
  var method: Method
  var verdict: bool

  action step = {
    nondet recv0 = Set(Literal, Param, Unknown).oneOf()
    nondet cb0 = Set(ParseInt, NumberParseInt, NumberCtor, ArrowWrap, OptionalString, OptionalNumber, Required).oneOf()
    nondet method0 = Set(MapCall, SomeCall).oneOf()
    all { recv' = recv0, cb' = cb0, method' = method0, verdict' = reports(recv0, cb0, method0) }
  }

  action init = step
}
