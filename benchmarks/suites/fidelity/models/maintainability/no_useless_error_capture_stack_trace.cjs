const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  NewTarget:
    'class E extends Error { constructor() { super(); Error.captureStackTrace(this, new.target); } }',
  NoCall: 'class E extends Error { constructor() { super(); } }',
  NotError:
    'class E extends Base { constructor() { super(); Error.captureStackTrace(this, new.target); } }',
  InMethod:
    'class E extends Error { m() { Error.captureStackTrace(this, new.target); } }',
  OwnName:
    'class E extends Error { constructor() { super(); Error.captureStackTrace(this, E); } }',
  OtherObject: 'function f(o) { Error.captureStackTrace(o, f); }',
};

module.exports = {
  rule: 'no-useless-error-capture-stack-trace',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
