// Model of eslint-plugin-lambda-security/no-open-admin-port (CWE-284).
// Contract (Rule Details): an ingress rule is reported when it covers SSH or RDP
// and its peer is every address. An unknown port or peer is not reported, and
// neither is a rule built from a library other than aws-cdk-lib.
module no_open_admin_port {
  type Port = Ssh | Rdp | Https | AllTraffic | AnyPortVar
  type Peer = AnyV4 | AnyV6 | Office | PeerVar
  type Src = Cdk | Other

  pure def reports(p: Port, q: Peer, o: Src): bool =
    o == Cdk and Set(Ssh, Rdp, AllTraffic).contains(p) and (q == AnyV4 or q == AnyV6)

  var port: Port
  var peer: Peer
  var src: Src
  var verdict: bool

  action step = {
    nondet p = Set(Ssh, Rdp, Https, AllTraffic, AnyPortVar).oneOf()
    nondet q = Set(AnyV4, AnyV6, Office, PeerVar).oneOf()
    nondet o = Set(Cdk, Other).oneOf()
    all { port' = p, peer' = q, src' = o, verdict' = reports(p, q, o) }
  }

  action init = step
}
