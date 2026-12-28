const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  ObjectAssign: "import assign from 'object-assign';",
  PFinally: "const f = require('p-finally');",
  DynamicImport: "await import('globalthis');",
  NotInTable: "import x from 'lodash';",
  ShadowedRequire: "function f(require) { require('p-finally'); }",
  Native: 'Object.assign(t, s);',
};

module.exports = {
  rule: 'no-unnecessary-polyfills',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  config: () => ({ targets: { chrome: '120', safari: '17', node: '20' } }),
  code: (s) => src(BODY[tag(s.shape)]),
};
