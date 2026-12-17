const { tag } = require('../../lib.cjs');

// the string literal body; Dynamic is handled by the caller
const VALUE = {
  Plain: 'javascript:alert(1)',
  Upper: 'JaVaScRiPt:alert(1)',
  LeadingSpace: ' javascript:alert(1)',
  LeadingControl: '\\u0001javascript:alert(1)',
  InnerTab: 'java\\tscript:alert(1)',
  InnerNewline: 'java\\nscript:alert(1)',
  Https: 'https://example.com',
  Mailto: 'mailto:a@b.c',
  Prefixed: 'xjavascript:alert(1)',
};

module.exports = {
  rule: 'no-javascript-url',
  filename: 'src/app.tsx',
  domain: 110, // 10 schemes x 11 sinks
  traces: 3000,
  key: (s) => `scheme=${tag(s.s)} sink=${tag(s.k)}`,
  code: (s) => {
    const sc = tag(s.s);
    const lit = sc === 'Dynamic' ? 'url' : `'${VALUE[sc]}'`;
    const attr = sc === 'Dynamic' ? '{url}' : `{${lit}}`;
    const sink = {
      JsxHref: `const a = <a href=${attr}>x</a>;`,
      JsxAction: `const a = <form action=${attr} />;`,
      AssignHref: `el.href = ${lit};`,
      AssignSrc: `el.src = ${lit};`,
      LocationAssign: `location.assign(${lit});`,
      WindowOpen: `window.open(${lit});`,
      SetAttrHref: `el.setAttribute('href', ${lit});`,
      JsxTitle: `const a = <a title=${attr}>x</a>;`,
      ReplaceCall: `const c = value.replace(${lit}, '');`,
      StartsWithGuard: `if (value.startsWith(${lit})) throw new Error('no');`,
      SetAttrTitle: `el.setAttribute('title', ${lit});`,
    };
    return sink[tag(s.k)] + '\n';
  },
};
