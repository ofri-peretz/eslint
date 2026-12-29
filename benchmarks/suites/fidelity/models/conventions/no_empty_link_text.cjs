const { tag } = require('../../lib.cjs');

const LABEL = {
  Empty: '',
  Spaces: '   ',
  Nbsp: '&nbsp;',
  BlankCode: '` `',
  ImageNoAlt: '![](./b.svg)',
  ImageBlankAlt: '![ ](./b.svg)',
  TwoBlankImages: '![](./a.svg) ![](./b.svg)',
  ImageAlt: '![Build](./b.svg)',
  Words: 'Install',
  Code: '`npm i`',
  Bold: '**Install**',
  Html: '<span></span>',
  ImageThenWords: '![](./b.svg) Build',
};
module.exports = {
  rule: 'no-empty-link-text',
  domain: 39, // 13 x 3
  traces: 312,
  markdown: true,
  filename: 'docs/guide.md',
  key: (s) => ['label', 'form'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const label = LABEL[tag(s.label)];
    const form = tag(s.form);
    if (form === 'Reference')
      return `See [${label}][ref].\n\n[ref]: ./install.md\n`;
    // An image with these words as its alt is not a link.
    if (form === 'Image') return `See ![${label}](./install.png).\n`;
    return `See [${label}](./install.md).\n`;
  },
};
