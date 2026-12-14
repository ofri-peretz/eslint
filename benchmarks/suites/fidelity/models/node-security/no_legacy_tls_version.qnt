// Model of eslint-plugin-node-security/no-legacy-tls-version (CWE-327).
// A tls/https/http2 call whose options object selects SSLv3, TLS 1.0 or TLS 1.1
// through minVersion, maxVersion or secureProtocol is reported. TLS 1.2 and
// newer (and the negotiating SSLv23 method) are not. A binding that is not the
// Node module is silent.
module no_legacy_tls_version {
  type Binding = Named | Namespace | RequireWhole | Local
  type Option = MinVersion | MaxVersion | SecureProtocol
  type Level = Old10 | Old11 | Modern12 | Newest

  pure def legacy(l: Level): bool = l == Old10 or l == Old11
  pure def reports(b: Binding, o: Option, l: Level): bool = b != Local and legacy(l)

  var binding: Binding
  var option: Option
  var level: Level
  var verdict: bool

  action step = {
    nondet b = Set(Named, Namespace, RequireWhole, Local).oneOf()
    nondet o = Set(MinVersion, MaxVersion, SecureProtocol).oneOf()
    nondet l = Set(Old10, Old11, Modern12, Newest).oneOf()
    all { binding' = b, option' = o, level' = l, verdict' = reports(b, o, l) }
  }

  action init = step
}
