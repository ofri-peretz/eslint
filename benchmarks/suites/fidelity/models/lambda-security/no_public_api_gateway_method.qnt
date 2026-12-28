// Model of eslint-plugin-lambda-security/no-public-api-gateway-method (CWE-306).
// Contract (Rule Details): authorizationType NONE on an apigateway method or L1
// method is reported, except on the OPTIONS verb (CORS preflight). An absent or
// variable authorizationType is not reported. An enum from another package is not.
module no_public_api_gateway_method {
  type Form = AddMethod | CfnMethod
  type Auth = None | Iam | Absent | Dynamic
  type Verb = Get | Options
  type Src = Cdk | Other

  pure def reports(a: Auth, v: Verb, s: Src): bool = s == Cdk and a == None and v == Get

  var form: Form
  var auth: Auth
  var verb: Verb
  var src: Src
  var verdict: bool

  action step = {
    nondet f = Set(AddMethod, CfnMethod).oneOf()
    nondet a = Set(None, Iam, Absent, Dynamic).oneOf()
    nondet v = Set(Get, Options).oneOf()
    nondet s = Set(Cdk, Other).oneOf()
    all { form' = f, auth' = a, verb' = v, src' = s, verdict' = reports(a, v, s) }
  }

  action init = step
}
