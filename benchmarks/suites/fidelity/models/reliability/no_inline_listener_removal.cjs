const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const METHOD = { Remove: 'removeEventListener', Add: 'addEventListener' };
const RECEIVER = { Ident: 'el', Member: 'this.el' };
const LISTENER = {
  Arrow: '() => this.close()',
  FnExpr: 'function () { close(); }',
  Bind: 'this.close.bind(this)',
  BindBracket: "this.close['bind'](this)",
  Named: 'onClose',
  MemberRef: 'this.onClose',
  Factory: "handlerFor('close')",
};

module.exports = {
  rule: 'no-inline-listener-removal',
  domain: 2 * 2 * 2 * 7,
  traces: 600,
  key: keyOf('method', 'spelling', 'receiver', 'listener'),
  code: (s) => {
    const name = METHOD[tag(s.method)];
    const recv = RECEIVER[tag(s.receiver)];
    const callee =
      tag(s.spelling) === 'Dot' ? `${recv}.${name}` : `${recv}['${name}']`;
    return [
      'declare function close(): void;',
      'declare function onClose(): void;',
      'declare function handlerFor(k: string): () => void;',
      'declare const el: HTMLElement;',
      'export class Dialog {',
      '  el = document.body;',
      '  onClose = () => {};',
      '  close() {}',
      '  detach() {',
      `    ${callee}('click', ${LISTENER[tag(s.listener)]});`,
      '  }',
      '}',
      '',
    ].join('\n');
  },
};
