const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const NAME = { Camel: 'myVar', Snake: 'my_var', Dollar: '$el' };

module.exports = {
  rule: 'variable-name',
  domain: 9,
  traces: 360,
  key: keyOf('name', 'site'),
  code: (s) => {
    const n = NAME[tag(s.name)];
    return {
      Param: `function f(${n}) { return ${n}; }`,
      Local: `function f() { const ${n} = 1; return ${n}; }`,
      TopLevel: `const ${n} = 1;\nexport { ${n} };`,
    }[tag(s.site)];
  },
};
