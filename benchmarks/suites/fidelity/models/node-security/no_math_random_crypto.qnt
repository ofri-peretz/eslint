// Model of eslint-plugin-node-security/no-math-random-crypto (CWE-338).
// Math.random() is reported when its value lands in a security-named variable
// or property, or is returned from a function whose name says it generates a
// credential. Correlation ids (requestId) and benign randomness (jitter, a
// slot index) are not. Every way of reaching Math.random counts. Where the draw
// GOES also decides: one that only picks an element, sets a timer delay or is
// compared (a sampling decision) is not a value, whatever its binding is called.
module no_math_random_crypto {
  // allowInTests (default true): a test file is skipped unless the option is turned
  // off. TestDefault = src/app.test.ts with the option at its default
  // (silent), TestFlip = the same file with allowInTests: false (reported as usual).
  type TestCtx = Prod | TestDefault | TestFlip
  pure def exempt(t: TestCtx): bool = t == TestDefault
  var testCtx: TestCtx
  type Spelling = Direct | Bracket | Destructured | GlobalThis
  type Name = SessionToken | Salt | Iv | Nonce | RequestId | JitterMs | Slot
  // HmacKey: the draw is the key argument of a node:crypto call, whatever any name says.
  type Context = VarDecl | PropAssign | ReturnFrom | HmacKey
  type Flow = Plain | Selection | Timer | Sampling

  pure def secretName(n: Name): bool = match n {
    | SessionToken => true
    | Salt => true
    | Iv => true
    | Nonce => true
    | _ => false
  }

  pure def reports(sp: Spelling, n: Name, c: Context, f: Flow): bool = (secretName(n) or c == HmacKey) and f == Plain

  var spelling: Spelling
  var name: Name
  var context: Context
  var flow: Flow
  var verdict: bool

  action step = {
    nondet sp = Set(Direct, Bracket, Destructured, GlobalThis).oneOf()
    nondet n = Set(SessionToken, Salt, Iv, Nonce, RequestId, JitterMs, Slot).oneOf()
    nondet c = Set(VarDecl, PropAssign, ReturnFrom, HmacKey).oneOf()
    nondet tc = Set(Prod, TestDefault, TestFlip).oneOf()
    // The flow varies on one anchor only, so the domain stays small.
    nondet f = (if (sp == Direct and n == SessionToken and c == VarDecl)
                  Set(Plain, Selection, Timer, Sampling)
                else Set(Plain)).oneOf()
    all { spelling' = sp, name' = n, context' = c, flow' = f, testCtx' = tc, verdict' = (reports(sp, n, c, f) and not(exempt(tc))) }
  }

  action init = step
}
