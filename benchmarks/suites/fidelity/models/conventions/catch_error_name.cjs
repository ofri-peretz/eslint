const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  Short: 'try {} catch (e) { log(e); }',
  Expected: 'try {} catch (error) { log(error); }',
  Suffix: 'try {} catch (readError) { log(readError); }',
  Unused: 'try {} catch (_) {}',
  Promise: 'p.catch((e) => log(e));',
  Schema: 's.catch((ctx) => ctx.input);',
};

module.exports = {
  rule: 'catch-error-name',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => CODE[tag(s.shape)] + '\n',
};
