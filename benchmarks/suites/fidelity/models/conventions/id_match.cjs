const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const NAME = {
  Camel: 'myName',
  Snake: 'my_name',
  Underscore: '_name',
  Dollar: '$name',
};

module.exports = {
  rule: 'id-match',
  domain: 12,
  traces: 480,
  key: keyOf('name', 'kind'),
  code: (s) => {
    const n = NAME[tag(s.name)];
    return {
      Const: `export const ${n} = 1;`,
      Func: `export function ${n}() {}`,
      Klass: `export class ${n} {}`,
    }[tag(s.kind)];
  },
};
