const { tag } = require('../../lib.cjs');

const ROLE = {
  Presentation: 'role="presentation"',
  NoneRole: 'role="none"',
  Upper: 'role="NONE"',
  Braced: "role={'presentation'}",
  Grid: 'role="grid"',
  NoRole: '',
  Dynamic: 'role={r}',
};
const EL = { Table: 'table', Component: 'Table', Div: 'div' };
module.exports = {
  rule: 'no-layout-table',
  domain: 21, // 7 x 3
  traces: 300,
  filename: 'src/app.tsx',
  key: (s) => ['role', 'el'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const el = EL[tag(s.el)];
    return `export const x = (r, Table) => <${el} ${ROLE[tag(s.role)]}><tbody><tr><td>a</td></tr></tbody></${el}>;\n`;
  },
};
