const { tag } = require('../../lib.cjs');

const row = (a, b) => `<tr><${a}>1</${a}><${b}>2</${b}></tr>`;
const body = (rows) => `<tbody>${rows}</tbody>`;
const GRID = {
  AllTd: body(row('td', 'td') + row('td', 'td')),
  HeadRow: body(row('th', 'th') + row('td', 'td')),
  HeadColumn: body(row('th', 'td') + row('th', 'td')),
  Partial: body(row('th', 'td') + row('td', 'td')),
  SpanColumn: body(
    '<tr><th rowSpan={2}>1</th><td>2</td></tr><tr><td>3</td></tr>',
  ),
  Mapped: body('{rows.map((r) => <tr key={r}><td>{r}</td></tr>)}'),
  Child: body('<Row />'),
  ExprRows: body('{rows}'),
  DirectRows: row('td', 'td') + row('td', 'td'),
};
const EXEMPT = {
  Plain: '',
  Presentation: 'role="presentation"',
  NoneRole: 'role="none"',
  DynRole: 'role={rows.role}',
  AriaHidden: 'aria-hidden="true"',
  HiddenAttr: 'hidden',
  InHidden: '',
  GridRole: 'role="grid"',
};
module.exports = {
  rule: 'no-headerless-table',
  domain: 72, // 9 x 8
  traces: 576,
  filename: 'src/app.tsx',
  key: (s) => ['grid', 'exempt'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const exempt = tag(s.exempt);
    const table = `<table ${EXEMPT[exempt]}>${GRID[tag(s.grid)]}</table>`;
    return `import { Row } from './ui';\nexport const x = (rows) => ${exempt === 'InHidden' ? `<div hidden>${table}</div>` : table};\n`;
  },
};
