// Model of eslint-plugin-node-security/no-timing-unsafe-compare (CWE-208).
// An equality operator over a secret-named operand is a timing oracle when the
// other side can be attacker-controlled (req / request / ctx / event roots).
// reportUnverifiedComparisons drops the attacker-controlled requirement; a
// string literal comparand is skipped unless reportLiteralComparands is on.
// nonSecretWords / nonSecretTails exclude collisions (authorId, tokenCount).
// A name ending in Id is a record key (localAuthId) unless a secret pattern
// ends in it too (sessionId). An If-None-Match header is attacker input that
// is not itself a secret: against the etag (a keyless content digest) it is
// silent, against a secret-named value or a keyed HMAC it still reports.
// A member of an enum the file declares, or a name typed with a literal union,
// holds a value the source writes out: it is a constant, whatever the member
// is called, so it is silent under every option. A transformed copy of another
// request value (a header with its Bearer prefix cut) is the caller's own value,
// so against a caller-supplied operand it is silent by default; a value the
// server stored (read back through a lookup table the file builds) against
// another stored value is silent too. crypto.timingSafeEqual is the safe twin.
module no_timing_unsafe_compare {
  // left: req.body.token | req.body.value | ctx.request.body.signature | userToken | submitted | req.headers['if-none-match']
  type Left = ReqBodyToken | ReqBodyValue | CtxSignature | UserToken | Submitted | IfNoneMatch | StoredConfig
  // right: storedToken | expectedHmac | tokenCount | authorId | 'access' | expected | localAuthId | sessionId
  //        | createHash(…).digest() of server content | createHmac(key, …).digest()
  //        | Grant.SecretKind, a member of an enum declared in the file
  //        | kind, a parameter typed 'access' | 'refresh'
  type Right = StoredToken | ExpectedHmac | TokenCount | AuthorId | Literal | Plain | LocalAuthId | SessionId | ContentDigest | HmacDigest | EnumMember | UnionTyped | RequestCopy | HeldSecret
  type Op = StrictEq | LooseNe | TimingSafe
  type Opt = Default | Unverified | Literals

  pure def leftSecret(l: Left): bool = match l {
    | ReqBodyToken => true
    | CtxSignature => true
    | UserToken => true
    | StoredConfig => true
    | _ => false
  }
  pure def leftUntrusted(l: Left): bool = match l {
    | ReqBodyToken => true
    | ReqBodyValue => true
    | CtxSignature => true
    | IfNoneMatch => true
    | _ => false
  }
  pure def rightSecret(r: Right): bool = match r {
    | StoredToken => true
    | ExpectedHmac => true
    | SessionId => true
    | ContentDigest => true
    | HmacDigest => true
    | HeldSecret => true
    | _ => false
  }
  // the request reaches the operand (a copy of a header, a lookup keyed by req)
  pure def rightUntrusted(r: Right): bool = match r {
    | RequestCopy => true
    | HeldSecret => true
    | _ => false
  }
  // the server stored it, whatever the request chose to look it up by
  pure def leftHeld(l: Left): bool = (l == StoredConfig)
  pure def rightHeld(r: Right): bool = (r == HeldSecret)
  // crossed a boundary the caller is not on the other side of
  pure def rightDerived(r: Right): bool = (r == HeldSecret)

  pure def reports(l: Left, r: Right, op: Op, o: Opt): bool =
    if (op == TimingSafe) false
    else if (r == EnumMember or r == UnionTyped) false
    else if (r == Literal) (o == Literals and leftSecret(l))
    else if (l == IfNoneMatch and r == ContentDigest) false
    else if (o == Unverified) (leftSecret(l) or rightSecret(r))
    else if (leftHeld(l) and rightHeld(r)) false
    else if (leftUntrusted(l) and rightUntrusted(r)) (leftSecret(l) or rightSecret(r)) and rightDerived(r)
    else (leftSecret(l) or rightSecret(r)) and (leftUntrusted(l) or rightUntrusted(r))

  var left: Left
  var right: Right
  var op: Op
  var opt: Opt
  var verdict: bool

  action step = {
    nondet l = Set(ReqBodyToken, ReqBodyValue, CtxSignature, UserToken, Submitted, IfNoneMatch, StoredConfig).oneOf()
    nondet r = Set(StoredToken, ExpectedHmac, TokenCount, AuthorId, Literal, Plain, LocalAuthId, SessionId, ContentDigest, HmacDigest, EnumMember, UnionTyped, RequestCopy, HeldSecret).oneOf()
    nondet p = Set(StrictEq, LooseNe, TimingSafe).oneOf()
    nondet o = Set(Default, Unverified, Literals).oneOf()
    all { left' = l, right' = r, op' = p, opt' = o, verdict' = reports(l, r, p, o) }
  }

  action init = step
}
