const { tag } = require('../../lib.cjs');

const TEXT = {
  Same: [
    ['', 'Plans'],
    ['', 'Plans'],
  ],
  CaseSpace: [
    ['', 'View  plans'],
    ['', 'view plans'],
  ],
  Label: [
    ['aria-label="Plans"', 'x'],
    ['aria-label="Plans"', 'y'],
  ],
  Title: [
    ['title="Plans"', ''],
    ['title="Plans"', ''],
  ],
  Nested: [
    ['', '<b>Plans</b>'],
    ['', 'Plans'],
  ],
  Differ: [
    ['', 'Basic'],
    ['', 'Pro'],
  ],
  LabelDiffers: [
    ['aria-label="Basic"', 'Plans'],
    ['aria-label="Pro"', 'Plans'],
  ],
  Variable: [
    ['', '{label}'],
    ['', '{label}'],
  ],
};
const HREF = {
  Paths: ['/a', '/b'],
  Identical: ['/a', '/a'],
  Scheme: ['http://e.example/a', 'https://e.example/a'],
  Fragment: ['/a#one', '/a#two'],
  Route: ['/#/one', '/#/two'],
  Query: ['/a?p=1', '/a?p=2'],
};
module.exports = {
  rule: 'no-conflicting-link-text',
  domain: 288, // 8 x 6 x 6
  traces: 2304,
  filename: 'src/app.tsx',
  key: (s) =>
    ['text', 'href', 'layout'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const layout = tag(s.layout);
    const [a, b] = TEXT[tag(s.text)].map(
      ([props, body], i) =>
        `<a href="${HREF[tag(s.href)][i]}" ${props}${layout === 'HiddenOne' && i === 1 ? ' hidden' : ''}>${body}</a>`,
    );
    const jsx = {
      Siblings: `<ul>${a}${b}</ul>`,
      HiddenOne: `<ul>${a}${b}</ul>`,
      Apart: `<ul><li>${a}</li><li>${b}</li></ul>`,
      Ternary: `<ul>{flag ? ${a} : ${b}}</ul>`,
      Mapped: `<ul>{items.map((i) => ${a})}${b}</ul>`,
    }[layout];
    const body =
      layout === 'Returns'
        ? `if (flag) return ${a}; return ${b};`
        : `return ${jsx};`;
    return `export function Nav({ flag, items, label }) { ${body} }\n`;
  },
};
