const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  IfElseTrueFalse:
    'function f() { if (a > b) { return true; } else { return false; } }',
  IfReturnFallthrough: 'function f() { if (a) return true; return false; }',
  FalseTrue: 'function f() { if (a) return false; return true; }',
  SameBoth: 'function f() { if (a) return true; else return true; }',
  ExtraStatement:
    'function f() { if (a) { log(); return true; } return false; }',
  NonBoolean: 'function f() { if (a) return 1; return 0; }',
  FlatSiblingIf:
    'function f() { if (a) return true; if (b) return true; return false; }',
};

module.exports = {
  rule: 'prefer-boolean-return',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
