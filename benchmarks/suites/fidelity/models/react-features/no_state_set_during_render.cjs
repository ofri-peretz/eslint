const { tag } = require('../../lib.cjs');

const HOOK = {
  Named: 'useState(0)',
  Namespace: 'React.useState(0)',
  NoInitial: 'useState()',
  Reducer: 'useReducer(r, 0)',
  OwnUseState: 'useOwn(0)',
};
const BODY = {
  Body: 'setN(1);',
  ArrowBody: 'setN(1);',
  AfterEarlyReturn: 'if (p) return null; setN(1);',
  Ternary: 'p ? setN(1) : null;',
  And: 'p && setN(1);',
  IfBlock: 'if (n !== p) { setN(p); }',
  Handler: 'const on = () => setN(1);',
  Effect: 'useEffect(() => { setN(1); }, []);',
  Lowercase: 'setN(1);',
};
module.exports = {
  rule: 'no-state-set-during-render',
  domain: 45, // 9 x 5
  traces: 360,
  filename: 'src/app.tsx',
  key: (s) => ['site', 'hook'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const site = tag(s.site);
    const b = `const [n, setN] = ${HOOK[tag(s.hook)]}; ${BODY[site]} return <p>{n}</p>;`;
    const fn =
      site === 'ArrowBody'
        ? `const C = ({ p }) => { ${b} };`
        : `function ${site === 'Lowercase' ? 'helper' : 'C'}({ p }) { ${b} }`;
    return `import * as React from 'react';\nimport { useState, useReducer, useEffect } from 'react';\nimport { useOwn } from './own';\n${fn}\n`;
  },
};
