const { tag } = require('../../lib.cjs');

module.exports = {
  domain: 40, // 4 positions x 5 URLs x 2 integrity states
  traces: 600,
  pkg: 'eslint-plugin-browser-security',
  rule: 'require-subresource-integrity',
  filename: 'src/app.tsx',
  key: (s) => `${tag(s.pos)}|${tag(s.url)}|${tag(s.sri)}`,
  code: (s) => {
    const u = {
      CrossOrigin: 'https://cdn.example.com/a',
      ProtoRel: '//cdn.example.com/a',
      SameOrigin: '/static/a',
      Loopback: 'https://localhost:3000/a',
      Cleartext: 'http://cdn.example.com/a',
    }[tag(s.url)];
    const hash =
      'sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC';
    const present = tag(s.sri) === 'Present';
    const integrity = present ? ` integrity="${hash}"` : '';
    return {
      JsxScript: `export const C = () => <script src="${u}.js"${integrity} />;`,
      JsxStylesheet: `export const C = () => <link rel="stylesheet" href="${u}.css"${integrity} />;`,
      JsxIcon: `export const C = () => <link rel="icon" href="${u}.ico"${integrity} />;`,
      ImperativeScript: [
        "const s = document.createElement('script');",
        `s.src = '${u}.js';`,
        present ? `s.integrity = '${hash}';` : '',
        'document.head.appendChild(s);',
      ].join('\n'),
    }[tag(s.pos)];
  },
  model: (s) => s.verdict,
};
