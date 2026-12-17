const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Bare: "throw Error('x');",
  BareType: "throw TypeError('x');",
  New: "throw new Error('x');",
  Variable: 'throw e;',
  Factory: "throw makeError('x');",
  Member: "throw a.Error('x');",
  Custom: "throw MyError('x');",
};

module.exports = {
  rule: 'throw-new-error',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
