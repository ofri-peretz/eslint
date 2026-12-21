const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  TypeofDecl:
    "export function f(x: unknown): boolean { return typeof x === 'string'; }",
  TypeofArrow:
    "export const f = (x: unknown): boolean => typeof x === 'number';",
  InstanceofArrow:
    'export const f = (e: unknown): boolean => e instanceof Error;',
  IsArray:
    'export function f(v: unknown): boolean { return Array.isArray(v); }',
  Predicate:
    "export function f(x: unknown): x is string { return typeof x === 'string'; }",
  NoAnnotation: "export const f = (x: unknown) => typeof x === 'string';",
  Compound:
    "export function f(x: unknown): boolean { return typeof x === 'object' && x !== null; }",
  Negated:
    "export function f(x: unknown): boolean { return typeof x !== 'string'; }",
  Property:
    "export function f(x: { a: unknown }): boolean { return typeof x.a === 'string'; }",
  LocalArray:
    'export function f(Array: { isArray(v: unknown): boolean }, x: unknown): boolean { return Array.isArray(x); }',
  Optional:
    "export function f(x?: unknown): boolean { return typeof x === 'string'; }",
  ExtraStatement:
    "export function f(x: unknown): boolean { log(x); return typeof x === 'string'; }",
};

module.exports = {
  rule: 'prefer-type-guard',
  domain: 12,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
