const { tag } = require('../../lib.cjs');

const EXPR = {
  Random: 'Math.random()',
  Now: 'Date.now()',
  Bracket: "Math['random']()",
  Template: '`row-${Math.random()}`',
  Concat: "'row-' + Date.now() + item.id",
  ToStr: 'Math.random().toString()',
  StringOf: 'String(Date.now())',
  StableId: 'item.id',
  StableTemplate: '`row-${item.id}`',
  OwnMath: 'seeded.random()',
  ViaVariable: 'id',
  Uuid: 'crypto.randomUUID()',
  Sliced: 'Math.random().toString(36).slice(2)',
};
const SLOT = {
  KeyOnDom: ['li', 'key'],
  KeyOnComponent: ['Row', 'key'],
  OtherProp: ['li', 'id'],
};
module.exports = {
  rule: 'no-generated-jsx-key',
  domain: 39, // 13 x 3
  traces: 312,
  filename: 'src/app.tsx',
  key: (s) => ['expr', 'slot'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const [el, prop] = SLOT[tag(s.slot)];
    return `import { Row, seeded } from './ui';\nconst id = Math.random();\nexport const list = (items) => items.map((item) => <${el} ${prop}={${EXPR[tag(s.expr)]}} />);\n`;
  },
};
