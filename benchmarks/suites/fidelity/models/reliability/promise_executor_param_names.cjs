const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const FIRST = {
  Resolve: 'resolve',
  UnderResolve: '_resolve',
  WrongFirst: 'yes',
  DestructuredFirst: '{ a }',
};
const SECOND = {
  Reject: ', reject',
  UnderReject: ', _reject',
  WrongSecond: ', no',
  DestructuredSecond: ', [b]',
  NoSecond: '',
};

module.exports = {
  rule: 'promise-executor-param-names',
  domain: 4 * 5 * 3,
  traces: 600,
  key: keyOf('first', 'second', 'form'),
  code: (s) => {
    const params = `${FIRST[tag(s.first)]}${SECOND[tag(s.second)]}`;
    const form = tag(s.form);
    const arg =
      form === 'Arrow'
        ? `(${params}) => {}`
        : form === 'FnExpr'
          ? `function (${params}) {}`
          : `executor /* ${params} */`;
    return [
      'declare const executor: () => void;',
      `new Promise(${arg});`,
      '',
    ].join('\n');
  },
};
