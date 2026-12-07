const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-blanket-eslint-disable',
  domain: 2 * 5 * 2 + 2 * 5 * 2 * 2,
  traces: 800,
  key: keyOf('directive', 'rules', 'placement', 'style'),
  code: (s) => {
    const name = {
      Disable: 'eslint-disable',
      DisableLine: 'eslint-disable-line',
      DisableNextLine: 'eslint-disable-next-line',
      Enable: 'eslint-enable',
    }[tag(s.directive)];
    const list = {
      NoRule: '',
      OneRule: ' no-console',
      TwoRules: ' no-console, no-debugger',
      NoRuleWithReason: ' -- generated code',
      OneRuleWithReason: ' no-console -- CLI output',
    }[tag(s.rules)];
    const text =
      tag(s.placement) === 'InProse'
        ? `see ${name}${list} in the guide`
        : `${name}${list}`;
    const comment =
      tag(s.style) === 'BlockComment' ? `/* ${text} */` : `// ${text}`;
    const line =
      tag(s.directive) === 'DisableLine' ? `run(); ${comment}` : comment;
    return src('declare function run(): void;', 'run();', line, 'run();');
  },
};
