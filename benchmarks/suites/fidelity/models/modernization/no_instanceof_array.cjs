const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const CHECK = {
  GlobalArray: ['export const isList = (v: unknown) => v instanceof Array;'],
  GlobalThisArray: [
    'export const isList = (v: unknown) => v instanceof globalThis.Array;',
  ],
  ImportedArray: [
    "import { Array } from 'effect';",
    'export const isList = (v: unknown) => v instanceof Array;',
  ],
  ParamArray: [
    'export const isOf = (v: unknown, Array: Function) => v instanceof Array;',
  ],
  ArrayOnLeft: ['export const isCtor = (F: Function) => Array instanceof F;'],
  OtherClass: ['export const isMap = (v: unknown) => v instanceof Map;'],
  StringCtor: ['export const ok = (v: unknown) => v instanceof String;'],
  NumberCtor: ['export const ok = (v: unknown) => v instanceof Number;'],
  BooleanCtor: ['export const ok = (v: unknown) => v instanceof Boolean;'],
  BigIntCtor: ['export const ok = (v: unknown) => v instanceof BigInt;'],
  SymbolCtor: ['export const ok = (v: unknown) => v instanceof Symbol;'],
  FunctionCtor: ['export const ok = (v: unknown) => v instanceof Function;'],
  GlobalThisString: [
    'export const ok = (v: unknown) => v instanceof globalThis.String;',
  ],
  ShadowedString: [
    "import { String } from 'effect';",
    'export const ok = (v: unknown) => v instanceof String;',
  ],
  ObjectCtor: ['export const ok = (v: unknown) => v instanceof Object;'],
  StringOnLeft: ['export const ok = (F: Function) => String instanceof F;'],
  IsArrayCall: ['export const isList = (v: unknown) => Array.isArray(v);'],
};

module.exports = {
  rule: 'no-instanceof-array',
  domain: 17 * 3,
  traces: 300,
  key: keyOf('spelling', 'allow'),
  config: (s) =>
    tag(s.allow) === 'Default' ? undefined : { allow: ['legacy-realm'] },
  code: (s) =>
    src(
      tag(s.allow) === 'Matched'
        ? ['// legacy-realm: every array here is built in this realm']
        : [],
      CHECK[tag(s.spelling)],
    ),
};
