const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Ok0: 'setTimeout(f, 10);',
  Ok1: 'run(f);',
  Ok2: 'setTimeout();',
  Ok3: 'setTimeout(...a);',
  Bad4: 'setTimeout(f);',
  Bad5: 'window.setInterval(f);',
  Bad6: 'globalThis["setTimeout"](f);',
};

module.exports = {
  rule: 'explicit-timer-delay',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
