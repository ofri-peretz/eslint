const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  ArrayInArray: 'const a = [...[1, 2], 3];',
  ObjectInObject: 'const o = { ...{ a: 1 } };',
  IterableArg: 'const s = new Set([...list]);',
  Clone: 'const a = [...list];',
  Concat: 'const a = [...x, ...y];',
  StableLoop: 'for (const v of [...set]) set.delete(v);',
};

module.exports = {
  rule: 'no-useless-spread',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
