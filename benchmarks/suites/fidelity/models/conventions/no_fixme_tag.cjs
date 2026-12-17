const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Upper: '// FIXME: broken',
  Lower: '// fixme',
  Ticket: '// FIXME PROJ-1',
  Embedded: '// fixmes',
  Plain: '// ok',
};

module.exports = {
  rule: 'no-fixme-tag',
  domain: 5,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
