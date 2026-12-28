// Model of eslint-plugin-lambda-security/require-encrypted-messaging (CWE-311).
// Contract (Rule Details): an SNS topic without a KMS key is reported; an L2 SQS
// queue only when it is explicitly UNENCRYPTED (it encrypts by default); an L1
// queue when neither encryption prop turns it on. A value from a variable is not
// known. A construct that does not come from aws-cdk-lib is not reported.
module require_encrypted_messaging {
  type Construct = Topic | CfnTopic | Queue | CfnQueue
  type Setting = Absent | On | Off | Dynamic
  type Src = Cdk | Other

  pure def reports(c: Construct, s: Setting, o: Src): bool =
    o == Cdk and (s == Off or (s == Absent and c != Queue))

  var construct: Construct
  var setting: Setting
  var src: Src
  var verdict: bool

  action step = {
    nondet c = Set(Topic, CfnTopic, Queue, CfnQueue).oneOf()
    nondet s = Set(Absent, On, Off, Dynamic).oneOf()
    nondet o = Set(Cdk, Other).oneOf()
    all { construct' = c, setting' = s, src' = o, verdict' = reports(c, s, o) }
  }

  action init = step
}
