// Model of eslint-plugin-import-next/prefer-native-lodash-alternative.
// A lodash / lodash-es / underscore call with a native equivalent is reported.
// Methods that also take objects need a proven array or string and a function
// iteratee. A local module or lodash/fp is not lodash.
module prefer_native_lodash_alternative {
  type From = Member | Named | PerMethod | Required | Underscore | Alias | Local | Fp
  type Call = Keys | IsArray | Uniq | MapArray | MapUnknown | MapShorthand | MapObject | IncludesString | IncludesUnknown | Chunk | Debounce

  pure def reports(from: From, call: Call): bool =
    and {
      not(Set(Local, Fp).contains(from)),
      Set(Keys, IsArray, Uniq, MapArray, IncludesString).contains(call),
    }

  var from: From
  var call: Call
  var verdict: bool

  action step = {
    nondet from0 = Set(Member, Named, PerMethod, Required, Underscore, Alias, Local, Fp).oneOf()
    nondet call0 = Set(Keys, IsArray, Uniq, MapArray, MapUnknown, MapShorthand, MapObject, IncludesString, IncludesUnknown, Chunk, Debounce).oneOf()
    all { from' = from0, call' = call0, verdict' = reports(from0, call0) }
  }

  action init = step
}
