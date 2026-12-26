const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Keyword: 'export type Subject = string;',
  AliasBefore: 'type Base = { a: 1 };\nexport type Subject = Base;',
  AliasAfter: 'export type Subject = Base;\ntype Base = { a: 1 };',
  Interface: 'interface Base { a: 1 }\nexport type Subject = Base;',
  Class: 'class Base {}\nexport type Subject = Base;',
  Enum: 'enum Base { A }\nexport type Subject = Base;',
  Imported: "import type { Base } from './base';\nexport type Subject = Base;",
  Undeclared: 'export type Subject = Base;',
  Qualified:
    'declare namespace ns { type Base = { a: 1 } }\nexport type Subject = ns.Base;',
  GenericInstance:
    'type Base<T> = { v: T };\nexport type Subject = Base<string>;',
  ObjectLiteral: 'export type Subject = { a: 1 };',
  Union: 'export type Subject = string | number;',
};

module.exports = {
  rule: 'no-redundant-type-alias',
  domain: 12,
  traces: 300,
  key: keyOf('body'),
  code: (s) => SOURCE[tag(s.body)] + '\n',
};
