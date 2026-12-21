const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const PARAM = { Paren: '(x)', Bare: 'x' };
const BODY = {
  Expr: 'x',
  BlockReturn: '{ return x; }',
  BlockMulti: '{ log(x); return x; }',
};
const OPT = {
  Default: undefined,
  Parens: { requireParameterParentheses: true },
  Braces: { requireBodyBraces: true },
  Both: { requireParameterParentheses: true, requireBodyBraces: true },
};

module.exports = {
  rule: 'arrow-function-convention',
  domain: 24,
  traces: 960,
  key: keyOf('param', 'body', 'opt'),
  config: (s) => OPT[tag(s.opt)],
  code: (s) =>
    `declare function log(v: unknown): void;\nexport const f = ${PARAM[tag(s.param)]} => ${BODY[tag(s.body)]};\n`,
};
