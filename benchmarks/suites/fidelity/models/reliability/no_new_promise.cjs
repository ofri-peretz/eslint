const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const FORM = {
  NewInline: 'new Promise((resolve) => resolve(1));',
  NewByRef: 'new Promise(executor);',
  NewNoArgs: 'new Promise();',
  NewOther: 'new Horse();',
  NewNamespaced: 'new ns.Promise(executor);',
  StaticCall: 'Promise.resolve(1);',
};

module.exports = {
  rule: 'no-new-promise',
  domain: 6,
  traces: 300,
  key: keyOf('form'),
  code: (s) =>
    [
      'declare const executor: () => void;',
      'declare const ns: any;',
      'declare class Horse {}',
      FORM[tag(s.form)],
      '',
    ].join('\n'),
};
