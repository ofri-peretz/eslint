// Model of eslint-plugin-lambda-security/require-secure-s3-bucket (CWE-284).
// Contract (Rule Details): a CDK S3 bucket is reported when public access is not
// blocked or a protection is switched off, when TLS is not enforced, or when
// versioning is off or unset. A value from a variable is not known. A bucket that
// does not come from aws-cdk-lib is not reported.
module require_secure_s3_bucket {
  type Block = BlockAbsent | BlockAll | BlockOff | BlockDynamic
  type Setting = Absent | On | Off | Dynamic
  type Src = Cdk | Other

  pure def bad(s: Setting): bool = s == Absent or s == Off

  var block: Block
  var ssl: Setting
  var versioned: Setting
  var src: Src
  var verdict: bool

  action step = {
    nondet b = Set(BlockAbsent, BlockAll, BlockOff, BlockDynamic).oneOf()
    nondet s = Set(Absent, On, Off, Dynamic).oneOf()
    nondet v = Set(Absent, On, Off, Dynamic).oneOf()
    nondet o = Set(Cdk, Other).oneOf()
    all {
      block' = b, ssl' = s, versioned' = v, src' = o,
      verdict' = (o == Cdk and (b == BlockAbsent or b == BlockOff or bad(s) or bad(v))),
    }
  }

  action init = step
}
