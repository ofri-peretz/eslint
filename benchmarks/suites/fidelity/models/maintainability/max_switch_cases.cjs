const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Few: 'switch (a) { case 1: x(); break; default: y(); }',
  Exactly30:
    'switch (a) { case 0: x(); case 1: x(); case 2: x(); case 3: x(); case 4: x(); case 5: x(); case 6: x(); case 7: x(); case 8: x(); case 9: x(); case 10: x(); case 11: x(); case 12: x(); case 13: x(); case 14: x(); case 15: x(); case 16: x(); case 17: x(); case 18: x(); case 19: x(); case 20: x(); case 21: x(); case 22: x(); case 23: x(); case 24: x(); case 25: x(); case 26: x(); case 27: x(); case 28: x(); case 29: x();}',
  Over30:
    'switch (a) { case 0: x(); case 1: x(); case 2: x(); case 3: x(); case 4: x(); case 5: x(); case 6: x(); case 7: x(); case 8: x(); case 9: x(); case 10: x(); case 11: x(); case 12: x(); case 13: x(); case 14: x(); case 15: x(); case 16: x(); case 17: x(); case 18: x(); case 19: x(); case 20: x(); case 21: x(); case 22: x(); case 23: x(); case 24: x(); case 25: x(); case 26: x(); case 27: x(); case 28: x(); case 29: x(); case 30: x();}',
  EmptyFallthrough:
    'switch (a) { case 0: case 1: case 2: case 3: case 4: case 5: case 6: case 7: case 8: case 9: case 10: case 11: case 12: case 13: case 14: case 15: case 16: case 17: case 18: case 19: case 20: case 21: case 22: case 23: case 24: case 25: case 26: case 27: case 28: case 29: case 30: case 31: case 32: case 33: case 34: case 35: case 36: case 37: case 38: case 39: x(); }',
};

module.exports = {
  rule: 'max-switch-cases',
  domain: 4,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
