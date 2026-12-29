const { tag } = require('../../lib.cjs');

const LIB = {
  Sub: ["import memoize from 'lodash/memoize';", 'memoize'],
  Named: ["import { memoize } from 'lodash';", 'memoize'],
  Es: ["import { memoize } from 'lodash-es';", 'memoize'],
  Member: ["import _ from 'underscore';", '_.memoize'],
  Required: ["const { memoize } = require('lodash');", 'memoize'],
  Local: ["import { memoize } from './cache';", 'memoize'],
};
const FN = {
  Two: '(a, b) => a + b',
  Rest: '(...args) => args',
  One: '(a) => a',
  Zero: '() => 1',
  Bound: 'bound',
  Declared: 'declared',
  Imported: 'remote',
};
const KEY = {
  Missing: '',
  Undef: ', undefined',
  Nul: ', null',
  Voided: ', void 0',
  Resolver: ', (a, b) => a + b',
};
module.exports = {
  rule: 'require-memoize-cache-key',
  domain: 210, // 6 x 7 x 5
  traces: 1680,
  key: (s) => ['lib', 'fn', 'key'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const [imp, call] = LIB[tag(s.lib)];
    return `${imp}\nimport { remote } from './remote';\nconst bound = (a, b) => a;\nfunction declared(a, b) { return a; }\nexport const m = ${call}(${FN[tag(s.fn)]}${KEY[tag(s.key)]});\n`;
  },
};
