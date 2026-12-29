const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../imports.cjs');

/** The class `Old`, exported, with its mark. */
const DECL = {
  JsDoc: ['/** @deprecated Use New instead. */', 'export class Old {}'],
  Custom: ['/** @obsolete */', 'export class Old {}'],
  Decorator: ['@deprecated', 'export class Old {}'],
  NoMark: ['export class Old {}'],
};
const DECORATOR = 'function deprecated(target: unknown) { return target; }';

/** How the use site names `Old`, and what it shadows. */
const REF = {
  Local: { ref: 'Old', shadow: 'Old' },
  ImportNamed: { ref: 'Old', shadow: 'Old' },
  ImportRenamed: { ref: 'O2', shadow: 'O2' },
  ImportNamespace: { ref: 'm.Old', shadow: 'm' },
};

const IMPORT = {
  Local: [],
  ImportNamed: ["import { Old } from './dep';"],
  ImportRenamed: ["import { Old as O2 } from './dep';"],
  ImportNamespace: ["import * as m from './dep';"],
};

function usage(u, { ref, shadow }) {
  switch (u) {
    case 'New':
      return [`export const v = new ${ref}();`];
    case 'Reference':
      return [`export const v = ${ref};`];
    case 'Shadowed':
      return [`export const f = (${shadow}: any) => ${ref};`];
    case 'ObjectKey':
      return ['export const o = { Old: 1 };'];
    default:
      return ['export const v = 1;'];
  }
}

const OPTS = {
  Defaults: undefined,
  AllowListed: { allow: ['Old'] },
  JsDocOff: { checkJSDoc: false },
  DecoratorsOff: { checkDecorators: false },
  CustomMarker: { deprecationMarkers: ['@obsolete'] },
};

/** A member of a module that is not itself deprecated, and one use of it. */
const API = src([
  // TypeScript reads a doc comment only when it starts its own line.
  'export class Api {',
  '  /** @deprecated */',
  '  old() {}',
  '  fresh() {}',
  '  /** @deprecated */',
  '  size = 1;',
  '}',
  '/** @deprecated */ export function load(a: string): void;',
  'export function load(a: number): void;',
  'export function load(_a: unknown) {}',
  '/** @deprecated */ export const gone = 1;',
]);
const MEMBER = {
  Method: ["import { Api } from './api';", 'new Api().old();'],
  PlainMethod: ["import { Api } from './api';", 'new Api().fresh();'],
  Property: [
    "import { Api } from './api';",
    'export const v = new Api().size;',
  ],
  Overload: ["import { load } from './api';", "load('a');"],
  OtherOverload: ["import { load } from './api';", 'load(1);'],
  Global: ["export const v = escape('a b');"],
  Reexport: ["export { gone } from './api';"],
};

const declFile = (mark) =>
  src(mark === 'Decorator' ? [DECORATOR] : [], DECL[mark]);

module.exports = {
  rule: 'no-deprecated',
  typed: true,
  domain: (4 * 4 * 5 * 5 + 7) * 2,
  traces: 40000,
  key: keyOf('member', 'checkUsages', 'where', 'mark', 'usage', 'opts'),
  config: (s) =>
    s.checkUsages
      ? { ...OPTS[tag(s.opts)], checkUsages: true }
      : OPTS[tag(s.opts)],
  files: (s) =>
    tag(s.member) !== 'NoMember'
      ? { 'src/api.ts': API }
      : tag(s.where) === 'Local'
        ? {}
        : { 'src/dep.ts': declFile(tag(s.mark)) },
  code: (s) => {
    if (tag(s.member) !== 'NoMember')
      return src(MEMBER[tag(s.member)], ['export {};']);
    const where = tag(s.where);
    return src(
      IMPORT[where],
      where === 'Local' ? declFile(tag(s.mark)).trimEnd().split('\n') : [],
      usage(tag(s.usage), REF[where]),
    );
  },
};
