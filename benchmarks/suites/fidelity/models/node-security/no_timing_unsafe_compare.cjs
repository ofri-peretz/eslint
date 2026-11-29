const { tag } = require('../../lib.cjs');

module.exports = {
  pkg: 'eslint-plugin-node-security',
  rule: 'no-timing-unsafe-compare',
  domain: 882, // 7 left x 14 right x 3 ops x 3 option sets
  traces: 10000,
  key: (s) => `${tag(s.left)}|${tag(s.right)}|${tag(s.op)}|${tag(s.opt)}`,
  config: (s) =>
    ({
      Default: {},
      Unverified: { reportUnverifiedComparisons: true },
      Literals: { reportLiteralComparands: true },
    })[tag(s.opt)],
  code: (s) => {
    const l = {
      ReqBodyToken: 'req.body.token',
      ReqBodyValue: 'req.body.value',
      CtxSignature: 'ctx.request.body.signature',
      UserToken: 'userToken',
      Submitted: 'submitted',
      IfNoneMatch: "req.headers['if-none-match']",
      StoredConfig: 'config.webhookSecret',
    }[tag(s.left)];
    const r = {
      StoredToken: 'storedToken',
      ExpectedHmac: 'expectedHmac',
      TokenCount: 'tokenCount',
      AuthorId: 'authorId',
      Literal: "'access'",
      Plain: 'expected',
      LocalAuthId: 'localAuthId',
      SessionId: 'sessionId',
      ContentDigest: "createHash('sha1').update('asset').digest('hex')",
      HmacDigest:
        "createHmac('sha256', expected).update('asset').digest('hex')",
      EnumMember: 'Grant.SecretKind',
      UnionTyped: 'kind',
      RequestCopy: 'requestCopy',
      HeldSecret: 'held.webhookSecret',
    }[tag(s.right)];
    const cmp = {
      StrictEq: `${l} === ${r}`,
      LooseNe: `${l} != ${r}`,
      TimingSafe: `timingSafeEqual(Buffer.from(String(${l})), Buffer.from(String(${r})))`,
    }[tag(s.op)];
    return `import { createHash, createHmac, timingSafeEqual } from 'node:crypto';\nenum Grant { SecretKind = 'secret' }\nconst lookup = new WeakMap<object, any>();\nasync function loadConfig(): Promise<any> { return {}; }\nexport async function check(req: any, ctx: any, userToken: string, submitted: string, storedToken: string, expectedHmac: string, tokenCount: number, authorId: string, expected: string, localAuthId: string, sessionId: string, kind: 'access' | 'refresh') {\n  const config = await loadConfig();\n  const held = lookup.get(req);\n  const requestCopy = req.headers.authorization.replace(/^Bearer /, '');\n  if (${cmp}) {\n    return true;\n  }\n  return false;\n}\n`;
  },
  model: (s) => s.verdict,
};
