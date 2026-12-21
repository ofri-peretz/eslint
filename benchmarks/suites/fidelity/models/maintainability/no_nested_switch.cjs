const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Flat: 'switch (a) { case 1: x(); }',
  Sequential: 'switch (a) { case 1: x(); }\nswitch (b) { case 1: y(); }',
  Nested: 'switch (a) { case 1: switch (b) { case 1: x(); } }',
  ThroughFunction:
    'switch (a) { case 1: f(() => { switch (b) { case 1: x(); } }); }',
};

module.exports = {
  rule: 'no-nested-switch',
  domain: 4,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
