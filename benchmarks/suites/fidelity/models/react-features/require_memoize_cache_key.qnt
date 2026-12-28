// Model of eslint-plugin-react-features/require-memoize-cache-key.
// lodash / underscore memoize keys on the first argument. With no resolver, an
// inline or same-file function of 2+ parameters or a rest parameter is reported.
module require_memoize_cache_key {
  type Lib = Sub | Named | Es | Member | Required | Local
  type Fn = Two | Rest | One | Zero | Bound | Declared | Imported
  type Key = Missing | Undef | Nul | Voided | Resolver

  pure def reports(lib: Lib, fn: Fn, key: Key): bool =
    and {
      lib != Local,
      Set(Two, Rest, Bound, Declared).contains(fn),
      key != Resolver,
    }

  var lib: Lib
  var fn: Fn
  var key: Key
  var verdict: bool

  action step = {
    nondet lib0 = Set(Sub, Named, Es, Member, Required, Local).oneOf()
    nondet fn0 = Set(Two, Rest, One, Zero, Bound, Declared, Imported).oneOf()
    nondet key0 = Set(Missing, Undef, Nul, Voided, Resolver).oneOf()
    all { lib' = lib0, fn' = fn0, key' = key0, verdict' = reports(lib0, fn0, key0) }
  }

  action init = step
}
