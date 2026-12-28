const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  ObjectUrl:
    'const b = new Blob(["a"]);\nconst f = new File([b], "a.txt");\nexport const u = URL.createObjectURL(f);',
  Bracket:
    'const b = new Blob(["a"]);\nconst f = new File([b], "a.txt");\nexport const u = URL["createObjectURL"](f);',
  Returned:
    'const b = new Blob(["a"]);\nconst f = new File([b], "a.txt");\nexport const u = f;',
  NameRead:
    'const b = new Blob(["a"]);\nconst f = new File([b], "a.txt");\nexport const u = f.name;',
  ManyParts:
    'const b = new Blob(["a"]);\nconst f = new File([b, b], "a.txt");\nexport const u = URL.createObjectURL(f);',
};

module.exports = {
  rule: 'no-blob-to-file',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
