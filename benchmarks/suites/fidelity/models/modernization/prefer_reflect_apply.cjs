const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Apply: 'f.apply(null, a);',
  ProtoApply: 'Function.prototype.apply.call(f, null, a);',
  Reflect: 'Reflect.apply(f, null, a);',
  One: 'f.apply(null);',
  Three: 'f.apply(a, b, c);',
  Spread: 'f.apply(...a);',
  Call: 'f.call(null, a);',
  Optional: 'f?.apply(null, a);',
};

module.exports = {
  rule: 'prefer-reflect-apply',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
