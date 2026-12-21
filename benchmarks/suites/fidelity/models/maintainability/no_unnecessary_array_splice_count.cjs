const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-unnecessary-array-splice-count',
  domain: 5,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      SpliceInfinity: src(
        'declare const items: number[];',
        'items.splice(1, Infinity);',
      ),
      SpliceLength: src(
        'declare const items: number[];',
        'items.splice(1, items.length);',
      ),
      SpliceTwo: src('declare const items: number[];', 'items.splice(1, 2);'),
      SpliceVariable: src(
        'declare const items: number[];',
        'declare const n: number;',
        'items.splice(1, n);',
      ),
      SpliceNoCount: src('declare const items: number[];', 'items.splice(1);'),
    }[tag(s.scenario)];
    return code;
  },
};
