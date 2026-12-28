const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Named: '#!/usr/bin/env node\nexport const a = 1;',
  Default: '#!/usr/bin/env node\nexport default 1;',
  Module: 'export const a = 1;',
  Script: '#!/usr/bin/env node\nconst a = 1;',
};

module.exports = {
  rule: 'no-exports-in-scripts',
  domain: 4,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
