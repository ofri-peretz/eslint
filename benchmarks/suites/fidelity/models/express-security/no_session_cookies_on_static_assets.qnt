// Model of eslint-plugin-express-security/no-session-cookies-on-static-assets (CWE-524).
// Express runs middleware in mount order. A bare app.use(session()) (express-session
// or cookie-session, directly or through a variable) that comes before an
// app.use(express.static()) / serve-static on the same app runs for static
// requests, so every asset response sets a cookie. Not reported: static first,
// the session scoped to a path, the two on different apps, no static mount, or a
// "session" that is not the package.
module no_session_cookies_on_static_assets {
  type Order = SessionFirst | StaticFirst | SessionOnly
  type Scope = Bare | Pathed
  type Where = SameApp | OtherApp
  type Source = Package | Local

  pure def reported(o: Order, sc: Scope, w: Where, src: Source): bool =
    o == SessionFirst and sc == Bare and w == SameApp and src == Package

  var o: Order
  var sc: Scope
  var w: Where
  var src: Source
  var verdict: bool

  action step = {
    nondet oo = Set(SessionFirst, StaticFirst, SessionOnly).oneOf()
    nondet ss = Set(Bare, Pathed).oneOf()
    nondet ww = Set(SameApp, OtherApp).oneOf()
    nondet sr = Set(Package, Local).oneOf()
    all { o' = oo, sc' = ss, w' = ww, src' = sr, verdict' = reported(oo, ss, ww, sr) }
  }

  action init = step
}
