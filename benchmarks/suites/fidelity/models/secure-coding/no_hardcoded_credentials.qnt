// Model of eslint-plugin-secure-coding/no-hardcoded-credentials (CWE-798).
// Contract: the VALUE's shape decides. Tier 1 (structural: prefixed API keys,
// AWS AKIA ids, JWTs, credentialed connection strings, 32+ char high-entropy
// mixed-case-with-digits blobs) is reported in any slot. Tier 2 (a 20-31 char
// random blob, a common weak password, a multi-class secret-shaped value) needs a
// credential-named slot; the weak name `key` counts only for a value that is
// already a random blob. Natural-word strings (i18n keys), sentences,
// placeholders and repeated characters are never reported. A charset constant is
// excluded from Tier 1 by the ascending-run check, but it still satisfies the
// literal Tier 2 test (>= 2 character classes, no whitespace, not natural words),
// so it is reported in a credential-named slot. An OpenAPI path template
// (`/access-token/{id}`) is an address, never a secret. A slash-namespaced
// error code (`infra_token/invalid_token`: lowercase words, no digits) is not
// a secret either, except in a password slot, where words joined by a slash
// may be a passphrase. The same code with a digit in it (CodeWithDigit) is a
// multi-class value like any other.
// A credential-named property handed on to a function bound by TypeScript's
// `import post = require('m')` is judged exactly like the same property
// anywhere else (ImportEqualsProp): the binding is not a session middleware,
// and resolving it must not end the run.
// A literal handed to a wallet SDK's mnemonic importer (`Wallet.fromPhrase` bound
// from 'ethers') is reported whatever its shape (WalletImporter): a seed phrase
// in the source is compromised.
// (The test-file skip is not modelled: the harness lints one filename per model.)
module no_hardcoded_credentials {
  type Value = StripeLive | GithubPat | AwsAkia | Jwt | DbUrl | Blob32
             | Blob25 | WeakPwd | MixedClass
             | I18nKey | Sentence | Placeholder | Repeated | Charset
             | RouteTemplate | ErrorCode | CodeWithDigit | Mnemonic
  type Slot = CredVar | NeutralVar | CredProp | WeakKeyProp | ImportEqualsProp | WalletImporter

  pure def structural(v: Value): bool = Set(StripeLive, GithubPat, AwsAkia, Jwt, DbUrl, Blob32).contains(v)

  pure def reports(v: Value, s: Slot): bool =
    s == WalletImporter
      or structural(v)
      or (Set(CredVar, CredProp, ImportEqualsProp).contains(s) and Set(Blob25, WeakPwd, MixedClass, Charset, CodeWithDigit).contains(v))
      or (s == CredVar and v == ErrorCode)
      or (s == WeakKeyProp and v == Blob25)

  var value: Value
  var slot: Slot
  var verdict: bool

  action step = {
    nondet v = Set(StripeLive, GithubPat, AwsAkia, Jwt, DbUrl, Blob32, Blob25, WeakPwd, MixedClass,
                   I18nKey, Sentence, Placeholder, Repeated, Charset,
                   RouteTemplate, ErrorCode, CodeWithDigit, Mnemonic).oneOf()
    nondet s = Set(CredVar, NeutralVar, CredProp, WeakKeyProp, ImportEqualsProp, WalletImporter).oneOf()
    all { value' = v, slot' = s, verdict' = reports(v, s) }
  }

  action init = step
}
