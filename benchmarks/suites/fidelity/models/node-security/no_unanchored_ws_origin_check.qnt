// Model of eslint-plugin-node-security/no-unanchored-ws-origin-check (CWE-1385).
// Contract (docs): a regex test of the WebSocket handshake's Origin is reported
// when any top-level alternative lacks a leading ^ or an unescaped trailing $.
// The handshake Origin is req.headers.origin of an 'upgrade' listener or of a
// ws server's 'connection' listener, or info.origin / info.req.headers.origin of
// a verifyClient callback. Plain HTTP handlers and non-ws servers are out of
// scope. Exact comparisons are never reported.
module no_unanchored_ws_origin_check {
  type Source = UpgradeReq | WsConnectionReq | VerifyInfo | VerifyInfoReq
              | HttpRequest | NetConnection
  type Regex = AnchoredBoth | NoEnd | NoStart | OneAltUnanchored
             | AllAltsAnchored | EscapedDollar | AnchoredGroup
  type Call = Test | Exec | Match

  pure def handshake(s: Source): bool =
    s == UpgradeReq or s == WsConnectionReq or s == VerifyInfo or s == VerifyInfoReq

  pure def anchored(r: Regex): bool =
    r == AnchoredBoth or r == AllAltsAnchored or r == AnchoredGroup

  pure def reports(s: Source, r: Regex, c: Call): bool = handshake(s) and not(anchored(r))

  var source: Source
  var regex: Regex
  var call: Call
  var verdict: bool

  action step = {
    nondet s = Set(UpgradeReq, WsConnectionReq, VerifyInfo, VerifyInfoReq,
                   HttpRequest, NetConnection).oneOf()
    nondet r = Set(AnchoredBoth, NoEnd, NoStart, OneAltUnanchored,
                   AllAltsAnchored, EscapedDollar, AnchoredGroup).oneOf()
    nondet c = Set(Test, Exec, Match).oneOf()
    all { source' = s, regex' = r, call' = c, verdict' = reports(s, r, c) }
  }

  action init = step
}
