const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Unread: 'export {}; const o = { min: 1, step: 2 }; use(o.min);',
  UnreadBracket: "export {}; const o = { min: 1, step: 2 }; use(o['min']);",
  AllRead: 'export {}; const o = { min: 1 }; use(o.min);',
  Passed: 'export {}; const o = { min: 1, step: 2 }; use(o);',
  Exported: 'export const o = { min: 1 }; use(o.min);',
  DynamicKey: 'export {}; const o = { min: 1, step: 2 }; use(o[k]);',
  NeverRead: 'export {}; const o = { min: 1 };',
};

module.exports = {
  rule: 'no-unused-properties',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
