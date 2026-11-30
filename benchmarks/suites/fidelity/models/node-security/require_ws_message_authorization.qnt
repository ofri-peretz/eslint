// Model of eslint-plugin-node-security/require-ws-message-authorization (CWE-639).
// Contract (docs): inside a ws server's connection -> message handler, a record
// of server state chosen by a message-derived key is reported when it is used
// (sent, passed on, or a method called on it) and no guard before it tests both
// the connection's identity (ws.<prop>) and that same key. A record of the
// connection's own state is not reported. A lookup only bound to a variable or
// only tested is left silent (the docs' ceiling: the login check has that shape).
// An emitter that is not a ws server is out of scope.
module require_ws_message_authorization {
  type Guard = NoGuard | EarlyReturn | WrapIf | ExistenceOnly | OtherKey
  type Use = Send | Push | BoundOnly | TestOnly
  type Store = ServerState | ConnectionState
  type Emitter = WsServer | PlainEmitter

  pure def guarded(g: Guard): bool = g == EarlyReturn or g == WrapIf

  pure def used(u: Use): bool = u == Send or u == Push

  pure def reports(g: Guard, u: Use, st: Store, e: Emitter): bool =
    e == WsServer and st == ServerState and used(u) and not(guarded(g))

  var guard: Guard
  var use: Use
  var store: Store
  var emitter: Emitter
  var verdict: bool

  action step = {
    nondet g = Set(NoGuard, EarlyReturn, WrapIf, ExistenceOnly, OtherKey).oneOf()
    nondet u = Set(Send, Push, BoundOnly, TestOnly).oneOf()
    nondet st = Set(ServerState, ConnectionState).oneOf()
    nondet e = Set(WsServer, PlainEmitter).oneOf()
    all { guard' = g, use' = u, store' = st, emitter' = e, verdict' = reports(g, u, st, e) }
  }

  action init = step
}
