const { tag } = require('../../lib.cjs');

module.exports = {
  domain: 20, // 5 options x 2 values x 2 sources
  traces: 600,
  pkg: 'eslint-plugin-browser-security',
  rule: 'no-unsafe-dompurify-config',
  filename: 'src/app.ts',
  key: (s) => `${tag(s.opt)}|${tag(s.setting)}|${tag(s.src)}`,
  code: (s) => {
    const unsafe = tag(s.setting) === 'Unsafe';
    const option = {
      AllowUnknown: `ALLOW_UNKNOWN_PROTOCOLS: ${unsafe}`,
      SanitizeDom: `SANITIZE_DOM: ${!unsafe}`,
      AddTags: `ADD_TAGS: ['${unsafe ? 'script' : 'b'}']`,
      AddAttr: `ADD_ATTR: ['${unsafe ? 'onclick' : 'target'}']`,
      UriRegexp: `ALLOWED_URI_REGEXP: ${unsafe ? '/.*/' : '/^https?:/i'}`,
    }[tag(s.opt)];
    return [
      tag(s.src) === 'Package'
        ? "import DOMPurify from 'dompurify';"
        : "import DOMPurify from './my-purify';",
      `DOMPurify.sanitize(html, { ${option} });`,
    ].join('\n');
  },
  model: (s) => s.verdict,
};
