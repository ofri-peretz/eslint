const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Resolve: 'new Promise(r => r(x));',
  Reject: 'new Promise((_, j) => { j(e); });',
  Fn: 'new Promise(function (r) { r(1); });',
  Passed: 'new Promise(r => setTimeout(r, 1));',
  Work: 'new Promise(r => { log(); r(1); });',
  Async: 'new Promise(async r => r(1));',
  Shorthand: 'Promise.resolve(x);',
};

module.exports = {
  rule: 'prefer-promise-shorthand',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
