const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'async () => { const a = await f(); a.b; };',
  Ok1: 'async () => await a.b;',
  Ok2: 'async () => { f(await g()); };',
  Bad3: 'async () => (await f()).b;',
  Bad4: 'async () => (await f())[0];',
  Bad5: 'async () => (await f()).g();',
};

module.exports = {
  rule: 'no-await-expression-member',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
