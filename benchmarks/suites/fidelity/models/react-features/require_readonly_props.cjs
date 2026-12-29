const { tag } = require('../../lib.cjs');

const PROPS = {
  Iface: 'P',
  Inline: '{ name: string }',
  Mixed: '{ readonly id: string; name: string }',
  Wrapped: 'Readonly<P>',
  Members: '{ readonly name: string }',
  Mapped: 'Frozen<P>',
  InlineReadonly: 'Readonly<{ name: string }>',
  Intersect: 'P & { id: string }',
  Union: 'P | { id: string }',
  Empty: '{}',
};
const SHAPE = {
  Decl: (t) => `export function Hello(props: ${t}) { return <p />; }`,
  Fragment: (t) => `export function Hello(props: ${t}) { return <></>; }`,
  Arrow: (t) => `export const Hello = (props: ${t}) => <p />;`,
  Lowercase: (t) => `export function hello(props: ${t}) { return <p />; }`,
  NoJsx: (t) => `export function Hello(props: ${t}) { return null; }`,
  TwoParams: (t) =>
    `export function Hello(props: ${t}, ref: unknown) { return <p />; }`,
  Ternary: (t) =>
    `export function Hello(props: ${t}) { return props ? <p /> : null; }`,
};
module.exports = {
  rule: 'require-readonly-props',
  domain: 70, // 10 x 7
  traces: 560,
  typed: true,
  filename: 'src/app.tsx',
  files: () => ({}),
  key: (s) => ['props', 'shape'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) =>
    `interface P { name: string }\ntype Frozen<T> = { readonly [K in keyof T]: T[K] };\n${SHAPE[tag(s.shape)](PROPS[tag(s.props)])}\n`,
};
