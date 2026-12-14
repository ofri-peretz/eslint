// Model of eslint-plugin-node-security/no-short-key-size (CWE-326).
// generateKeyPair(Sync) for an RSA or DSA key with a literal modulusLength under
// 2048 is reported. 2048 and above, a length the rule cannot read, and key types
// with no modulus (ec) are not. A binding that is not crypto is silent.
module no_short_key_size {
  type Binding = Named | Renamed | Namespace | RequireWhole | Local
  type Fn = Sync | Async
  type KeyType = Rsa | Dsa | Ec
  type Len = Short | JustShort | Floor | Long | Unknown

  pure def short(l: Len): bool = l == Short or l == JustShort
  pure def reports(b: Binding, t: KeyType, l: Len): bool =
    b != Local and t != Ec and short(l)

  var binding: Binding
  var fn: Fn
  var keyType: KeyType
  var len: Len
  var verdict: bool

  action step = {
    nondet b = Set(Named, Renamed, Namespace, RequireWhole, Local).oneOf()
    nondet f = Set(Sync, Async).oneOf()
    nondet t = Set(Rsa, Dsa, Ec).oneOf()
    nondet l = Set(Short, JustShort, Floor, Long, Unknown).oneOf()
    all { binding' = b, fn' = f, keyType' = t, len' = l, verdict' = reports(b, t, l) }
  }

  action init = step
}
