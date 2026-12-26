// Model of eslint-plugin-lambda-security/require-encrypted-storage (CWE-311).
// Contract (Rule Details): a CDK volume, file system or search domain is reported
// when encryption is explicitly off, or absent on a construct that does not
// encrypt by default (everything except the L2 EFS FileSystem). A value from a
// variable is not known, so it is not reported. A construct that does not come
// from aws-cdk-lib is not reported.
module require_encrypted_storage {
  type Construct = Volume | EfsL2 | EfsL1 | Domain
  type Setting = Absent | On | Off | Dynamic
  type Src = Cdk | Other

  pure def reports(c: Construct, s: Setting, o: Src): bool =
    o == Cdk and (s == Off or (s == Absent and c != EfsL2))

  var construct: Construct
  var setting: Setting
  var src: Src
  var verdict: bool

  action step = {
    nondet c = Set(Volume, EfsL2, EfsL1, Domain).oneOf()
    nondet s = Set(Absent, On, Off, Dynamic).oneOf()
    nondet o = Set(Cdk, Other).oneOf()
    all { construct' = c, setting' = s, src' = o, verdict' = reports(c, s, o) }
  }

  action init = step
}
