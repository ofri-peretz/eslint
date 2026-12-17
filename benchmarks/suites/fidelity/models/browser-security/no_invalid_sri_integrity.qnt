// Model of eslint-plugin-browser-security/no-invalid-sri-integrity (CWE-353).
// Every space-separated token of a static integrity value must be
// sha256|sha384|sha512 - base64 digest of exactly 32/48/64 bytes (optional
// ?options). A browser silently skips a bad token, so the resource loads
// unprotected. Checked on <script>/<link> and on .integrity / setAttribute;
// other elements and dynamic values are out of scope.
module no_invalid_sri_integrity {
  type Value = Sha256 | Sha384 | Sha512 | Sha256Options | TwoValid | Truncated | WrongAlgorithm | Sha1 | Empty | NoAlgorithm | OneBad | WrongLength | BadPadding | Dynamic
  type Host = ScriptJsx | LinkJsx | DivJsx | AssignProp | SetAttr

  pure def invalid(v: Value): bool =
    v == Truncated or v == WrongAlgorithm or v == Sha1 or v == Empty
    or v == NoAlgorithm or v == OneBad or v == WrongLength or v == BadPadding

  var v: Value
  var h: Host
  var verdict: bool

  action step = {
    nondet vv = Set(Sha256, Sha384, Sha512, Sha256Options, TwoValid, Truncated, WrongAlgorithm, Sha1, Empty, NoAlgorithm, OneBad, WrongLength, BadPadding, Dynamic).oneOf()
    nondet hh = Set(ScriptJsx, LinkJsx, DivJsx, AssignProp, SetAttr).oneOf()
    all { v' = vv, h' = hh, verdict' = (invalid(vv) and hh != DivJsx) }
  }

  action init = step
}
