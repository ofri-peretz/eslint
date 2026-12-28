const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Bad0: '({ ...(c ? { a } : {}) });',
  Bad1: '({ ...(c ? { a } : undefined) });',
  Bad2: '({ ...(c ? { a } : null) });',
  Bad3: '({ ...(c ? {} : { a }) });',
  Ok0: '({ ...(c && { a }) });',
  Ok1: '({ ...(c ? { a } : { b }) });',
  Ok2: '({ ...(c ? {} : undefined) });',
  Ok3: '[...(c ? [a] : [])];',
};

module.exports = {
  rule: 'consistent-conditional-object-spread',
  domain: 8,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
