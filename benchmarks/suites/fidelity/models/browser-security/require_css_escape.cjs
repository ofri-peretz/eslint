const { tag } = require('../../lib.cjs');

const ARG = {
  Static: "'#main'",
  TemplateRaw: '`#${id}`',
  TemplateEscaped: '`#${CSS.escape(id)}`',
  TemplateMixed: '`#${CSS.escape(a)} ${b}`',
  ConcatRaw: "'.' + name",
  ConcatEscaped: "'.' + CSS.escape(name)",
  Variable: 'selector',
  NoExpressionTemplate: '`#main`',
};

module.exports = {
  rule: 'require-css-escape',
  domain: 48, // 8 args x 6 methods
  traces: 1500,
  key: (s) => `arg=${tag(s.a)} method=${tag(s.m)}`,
  code: (s) => {
    const arg = ARG[tag(s.a)];
    const m = tag(s.m);
    const call = {
      QuerySelector: `el.querySelector(${arg});`,
      QuerySelectorAll: `el.querySelectorAll(${arg});`,
      Matches: `el.matches(${arg});`,
      Closest: `el.closest(${arg});`,
      GetAttribute: `el.getAttribute(${arg});`,
      PlainFunction: `querySelector(${arg});`,
    };
    return call[m] + '\n';
  },
};
