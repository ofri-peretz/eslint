const { tag } = require('../../lib.cjs');

const LIB = {
  Sub: ["import debounce from 'lodash/debounce';", 'debounce'],
  Named: ["import { debounce } from 'lodash';", 'debounce'],
  EsNamed: ["import { throttle } from 'lodash-es';", 'throttle'],
  Member: ["import _ from 'lodash';", '_.throttle'],
  Underscore: ["import _ from 'underscore';", '_.debounce'],
  Required: ["const debounce = require('lodash/debounce');", 'debounce'],
  Local: ["import { debounce } from './timing';", 'debounce'],
};
const WRAP = {
  Bare: (c) => `const f = ${c};`,
  Memo: (c) => `const f = useMemo(() => ${c}, []);`,
  Callback: (c) => `const f = useCallback(${c}, []);`,
  RefInit: (c) => `const f = useRef(${c});`,
  LazyRef: (c) =>
    `const f = useRef(null); if (!f.current) { f.current = ${c}; }`,
  Unguarded: (c) => `const f = useRef(null); f.current = ${c};`,
};
const SITE = {
  Component: (b) => `function Search() { ${b} return <input onChange={f} />; }`,
  Arrow: (b) => `const Search = () => { ${b} return <input onChange={f} />; };`,
  Hook: (b) => `function useSearch() { ${b} return f; }`,
  ClassRender: (b) =>
    `class Search extends React.Component { render() { ${b} return <input onChange={f} />; } }`,
  Module: (b) => b,
  Helper: (b) => `function build() { ${b} return f; }`,
};
module.exports = {
  rule: 'no-debounce-in-render',
  domain: 252, // 6 x 7 x 6
  traces: 2016,
  filename: 'src/app.tsx',
  key: (s) => ['site', 'lib', 'wrap'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const [imp, fn] = LIB[tag(s.lib)];
    return `import React, { useMemo, useCallback, useRef } from 'react';\n${imp}\n${SITE[tag(s.site)](WRAP[tag(s.wrap)](`${fn}(query, 300)`))}\n`;
  },
};
