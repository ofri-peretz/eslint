const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Five: 'function a() { function b() { function c() { function d() { function e() {} } } } }',
  Six: 'function a() { function b() { function c() { function d() { function e() { function f() {} } } } } }',
  SixBehindTestCallbacks:
    "describe('x', () => { it('y', () => { function a() { function b() { function c() { function d() { function e() {} } } } } }); });",
};

module.exports = {
  rule: 'no-nested-functions',
  domain: 3,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
