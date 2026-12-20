const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Buffer: 'JSON.parse(fs.readFileSync(f));',
  Utf8: 'JSON.parse(fs.readFileSync(f, "utf8"));',
  Other: 'JSON.parse(s);',
  Plain: 'fs.readFileSync(f);',
};

module.exports = {
  rule: 'consistent-json-file-read',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
