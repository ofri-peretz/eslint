const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: 'type T = [a: string, number];',
  Bad1: 'type T = [string, ...rest: number[]];',
  Bad2: 'type T = [a: string, ...number[]];',
  Bad3: 'type T = [a: string, number, boolean];',
  Ok0: 'type T = [a: string, b: number];',
  Ok1: 'type T = [string, number];',
  Ok2: 'type T = [a: string, ...rest: number[]];',
  Ok3: 'type T = [a?: string, b?: number];',
};

module.exports = {
  rule: 'consistent-tuple-labels',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
