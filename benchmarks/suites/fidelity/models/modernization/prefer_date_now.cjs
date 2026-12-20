const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  GetTime: 'const t = new Date().getTime();',
  ValueOf: 'const t = new Date().valueOf();',
  UnaryPlus: 'const t = +new Date();',
  NumberCall: 'const t = Number(new Date());',
  DateNow: 'const t = Date.now();',
  WithArg: 'const t = new Date(x).getTime();',
  Variable: 'const t = d.getTime();',
  ToIso: 'const t = new Date().toISOString();',
};

module.exports = {
  rule: 'prefer-date-now',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
