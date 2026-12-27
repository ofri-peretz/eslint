const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  MapFlat: 'const x = a.map(f).flat();',
  MapFlatOne: 'const x = a.map(f).flat(1);',
  MapFlatTwo: 'const x = a.map(f).flat(2);',
  FlatMap: 'const x = a.flatMap(f);',
  FilterFlat: 'const x = a.filter(f).flat();',
  MapOnly: 'const x = a.map(f);',
  ReactChildren: 'const x = React.Children.map(c, f).flat();',
};

module.exports = {
  rule: 'prefer-array-flat-map',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
