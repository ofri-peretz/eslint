// Model of eslint-plugin-lambda-security/no-public-database-instance (CWE-284).
// Contract (Rule Details): an RDS or DMS instance is reported when
// publiclyAccessible is the literal true or vpcSubnets selects the PUBLIC subnet
// type. A value from a variable, a private subnet and a class from another
// package are not reported.
module no_public_database_instance {
  type Construct = Instance | Cluster | CfnDb | Dms
  type Flag = Absent | True | False | Dynamic
  type Subnet = None | Public | Private
  type Src = Cdk | Other

  pure def reports(f: Flag, n: Subnet, s: Src): bool = s == Cdk and (f == True or n == Public)

  var construct: Construct
  var flag: Flag
  var subnet: Subnet
  var src: Src
  var verdict: bool

  action step = {
    nondet c = Set(Instance, Cluster, CfnDb, Dms).oneOf()
    nondet f = Set(Absent, True, False, Dynamic).oneOf()
    nondet n = Set(None, Public, Private).oneOf()
    nondet s = Set(Cdk, Other).oneOf()
    all { construct' = c, flag' = f, subnet' = n, src' = s, verdict' = reports(f, n, s) }
  }

  action init = step
}
