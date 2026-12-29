const { tag } = require('../../lib.cjs');

const HOOK = {
  Named: ["import { useState } from 'react';", 'useState(0)'],
  Namespace: ["import * as React from 'react';", 'React.useState(0)'],
  Reducer: ["import { useReducer } from 'react';", 'useReducer(r, 0)'],
  Custom: ["import { useField } from './field';", 'useField(0)'],
  OwnUseState: ["import { useState } from './store';", 'useState(0)'],
};
const ARG = {
  State: 'const on = () => setN(n);',
  Next: 'const on = (next) => setN(next);',
  Identity: 'const on = () => setN((x) => x);',
  Copy: 'const c = n; const on = () => setN(c);',
  PlusOne: 'const on = () => setN(n + 1);',
  ShadowingParam: 'const on = (n) => setN(n);',
};
module.exports = {
  rule: 'no-set-state-to-current-value',
  domain: 30, // 5 x 6
  traces: 300,
  filename: 'src/app.tsx',
  key: (s) => ['hook', 'arg'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const [imp, init] = HOOK[tag(s.hook)];
    return `${imp}\nfunction C() { const [n, setN] = ${init}; ${ARG[tag(s.arg)]} return <p onClick={on}>{n}</p>; }\n`;
  },
};
