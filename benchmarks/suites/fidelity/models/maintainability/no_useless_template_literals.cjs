const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Str: "const s = `id-${'a'}`;",
  Num: 'const s = `id-${1}`;',
  Null: 'const s = `${null}`;',
  Ident: 'const s = `id-${n}`;',
  Plain: 'const s = `id-1`;',
  Tagged: 'const s = html`${1}`;',
};

module.exports = {
  rule: 'no-useless-template-literals',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
