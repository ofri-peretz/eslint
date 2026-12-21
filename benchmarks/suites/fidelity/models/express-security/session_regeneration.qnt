// Model of eslint-plugin-express-security/session-regeneration (CWE-384).
// In an express file, a handler that sets an identity key on req.session
// (user, userId, isAuthenticated, ...) must call req.session.regenerate() first
// in the same handler. Reported: the assignment with no regenerate, or with the
// regenerate after it, or with the regenerate in another handler. Not reported:
// regenerate first, a logout value (null/false), a key that is not an identity
// key, a file that is not express.
module session_regeneration {
  type Regen = None | Before | After | OtherHandler
  type Value = Truthy | Null
  type Key = Identity | Other
  type Ctx = Express | NoExpress

  pure def reported(r: Regen, v: Value, k: Key, c: Ctx): bool =
    c == Express and k == Identity and v == Truthy and r != Before

  var r: Regen
  var v: Value
  var k: Key
  var c: Ctx
  var verdict: bool

  action step = {
    nondet rr = Set(None, Before, After, OtherHandler).oneOf()
    nondet vv = Set(Truthy, Null).oneOf()
    nondet kk = Set(Identity, Other).oneOf()
    nondet cc = Set(Express, NoExpress).oneOf()
    all { r' = rr, v' = vv, k' = kk, c' = cc, verdict' = reported(rr, vv, kk, cc) }
  }

  action init = step
}
