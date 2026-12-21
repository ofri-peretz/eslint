const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  OptBool: 'export function f(flag?: boolean) { return flag; }',
  OptBoolArrow: 'export const f = (flag?: boolean) => flag;',
  Defaulted: 'export function f(flag = false) { return flag; }',
  Required: 'export function f(flag: boolean) { return flag; }',
  OptString: 'export function f(name?: string) { return name; }',
  OptUnion: 'export function f(flag?: boolean | undefined) { return flag; }',
  Overload: 'export declare function f(flag?: boolean): void;',
};

module.exports = {
  rule: 'bool-param-default',
  domain: 7,
  traces: 300,
  key: keyOf('param'),
  code: (s) => CODE[tag(s.param)] + '\n',
};
