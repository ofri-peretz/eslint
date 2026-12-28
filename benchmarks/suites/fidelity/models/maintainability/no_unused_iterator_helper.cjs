const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  FromMap: 'Iterator.from(xs).map(log);',
  ValuesFilter: 'const a = [1, 2, 3]; a.values().filter(isOdd);',
  EntriesTake: 'const a = [1, 2, 3]; a.entries().take(2);',
  ForEach: 'Iterator.from(xs).forEach(log);',
  Assigned: 'const a = [1, 2, 3]; const b = a.values().filter(isOdd);',
  ArrayMap: 'const a = [1, 2, 3]; a.map(log);',
  Voided: 'void Iterator.from(xs).map(log);',
};

module.exports = {
  rule: 'no-unused-iterator-helper',
  domain: 7,
  traces: 175,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
