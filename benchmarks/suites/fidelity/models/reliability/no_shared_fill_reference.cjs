const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const VALUE = {
  NumberValue: '0',
  StringValue: "''",
  ArrowValue: '() => ({})',
  RegexLiteral: '/a/',
  NewRegExp: "new RegExp('a')",
  ObjectLiteral: '{ count: 0 }',
  ArrayLiteral: '[]',
  NewMap: 'new Map()',
  ClassValue: 'class {}',
  ConstObject: 'shared',
  LetReassigned: 'changing',
  Unknown: 'holder.value',
};
const RECEIVER = {
  NewArray: 'new Array(3)',
  ArrayCall: 'Array(3)',
  ConstNewArray: 'slots',
  ArrayParam: 'list',
  UntypedCall: 'make()',
  TypedArrayConst: 'bytes',
  ShapeParam: 'shape',
  MapReturn: 'table()',
  BufferAlloc: 'Buffer.alloc(3)',
  InlineTyped: 'new Uint8Array(3)',
  OwnObject: 'own',
  Imported: 'builders',
};

module.exports = {
  rule: 'no-shared-fill-reference',
  domain: 12 * 12 * 2,
  traces: 6000,
  key: keyOf('value', 'receiver', 'call'),
  code: (s) =>
    [
      "import { builders } from './doc';",
      'declare const holder: { value: object };',
      'const own = { fill(v: unknown) { return v; } };',
      'declare function make(): any;',
      'declare function table(): Map<string, number>;',
      'const shared = {};',
      'let changing = {};',
      'changing = 1;',
      'const slots = new Array(3);',
      'const bytes = new Uint8Array(3);',
      'export function f(list: object[], shape: { fill(v: unknown): unknown }) {',
      `  return ${RECEIVER[tag(s.receiver)]}${tag(s.call) === 'Optional' ? '?.' : '.'}fill(${VALUE[tag(s.value)]});`,
      '}',
      '',
    ].join('\n'),
};
