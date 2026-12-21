const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const NAME = {
  Camel: 'myFn',
  Pascal: 'MyFn',
  Snake: 'my_fn',
};

module.exports = {
  rule: 'function-name',
  domain: 12,
  traces: 480,
  key: keyOf('name', 'site'),
  code: (s) => {
    const n = NAME[tag(s.name)];
    return {
      Decl: `function ${n}() {}`,
      VarArrow: `const ${n} = () => {};`,
      Method: `class K { ${n}() {} }`,
      Prop: `const o = { ${n}() {} };`,
    }[tag(s.site)];
  },
};
