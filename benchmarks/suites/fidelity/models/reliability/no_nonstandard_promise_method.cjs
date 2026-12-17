const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const T = {
  StaticAll: 'Promise.all',
  StaticWithResolvers: 'Promise.withResolvers',
  StaticName: 'Promise.name',
  StaticDone: 'Promise.done',
  StaticStringKey: "Promise['map']",
  StaticDynamicKey: 'Promise[key]',
  ProtoThen: 'Promise.prototype.then',
  ProtoFinally: 'Promise.prototype.finally',
  ProtoConstructor: 'Promise.prototype.constructor',
  ProtoDone: 'Promise.prototype.done',
  ProtoDynamicKey: 'Promise.prototype[key]',
  OtherObjectDone: 'other.done',
};

module.exports = {
  rule: 'no-nonstandard-promise-method',
  domain: 12,
  traces: 400,
  key: keyOf('target'),
  code: (s) =>
    [
      'declare const key: string;',
      'declare const other: any;',
      `void ${T[tag(s.target)]};`,
      '',
    ].join('\n'),
};
