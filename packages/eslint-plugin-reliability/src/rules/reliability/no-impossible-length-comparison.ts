/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-impossible-length-comparison
 * `.length` and `.size` are never negative, so `arr.length < 0` is always
 * false and `arr.length >= 0` is always true. The check was meant to be
 * `=== 0` or `> 0`. Reported: a comparison of `x.length` or `x.size` with a
 * static number (a literal, `Number.X`/`Math.X`, or a `const` bound to one)
 * whose result is fixed by that fact. `.size` is a collection count only on a
 * Map/Set, so it is reported only on a receiver that is one (`new Map/Set`, or
 * a `Map`/`Set` type annotation) or that is not declared in the file; a
 * parameter or local of unknown origin is a plain record whose numeric `size`
 * field (a file size, a bubble size) may be a sentinel. A `.length` read that
 * a `typeof x.length === 'number'` or `Number.isX(x.length)` check in the same
 * `&&` chain proves to be a plain number is skipped as well. Not reported: a `this` or `super`
 * receiver (a class may define its own `size`), an optional chain, an object
 * literal binding (its `length` is whatever it says), a `width`/`height`/
 * `depth` check beside it (`length` is a dimension there), and a `length: number`
 * field of a data record type declared in the file (other properties, no methods).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'impossible';
type RuleOptions = [];

const FLIP: Record<string, string> = {
  '<': '>',
  '<=': '>=',
  '>': '<',
  '>=': '<=',
};

/** The result when `length OP v` is fixed for every length ≥ 0, else null. */
function fixedResult(op: string, v: number): boolean | null {
  switch (op) {
    case '<':
      return v <= 0 ? false : null;
    case '<=':
      return v < 0 ? false : null;
    case '>':
      return v < 0 ? true : null;
    case '>=':
      return v <= 0 ? true : null;
    case '==':
    case '===':
      return v < 0 ? false : null;
    case '!=':
    case '!==':
      return v < 0 ? true : null;
    default:
      return null;
  }
}

const TS_WRAPPERS = new Set<string>([
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSNonNullExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
]);

/** `x as T`, `x!`, `x satisfies T`, `<T>x` are all `x` at run time. */
function unwrap(node: TSESTree.Node): TSESTree.Node {
  while (TS_WRAPPERS.has(node.type))
    node = (node as TSESTree.TSAsExpression).expression;
  return node;
}

/** `a.length`, `a.b.size`: a plain `.length`/`.size` read with no optional link. */
function isLength(n: TSESTree.Node): n is TSESTree.MemberExpression {
  return (
    n.type === AST_NODE_TYPES.MemberExpression &&
    !n.optional &&
    // @vocabulary ECMAScript: Array/String/TypedArray .length, Map/Set .size.
    ['length', 'size'].includes(propertyName(n) ?? '')
  );
}

/** The receiver chain has `?.` (a ChainExpression: the read may be `undefined`), or is `this`/`super`. */
function hasUnknownReceiver(object: TSESTree.Node): boolean {
  for (let n = unwrap(object); ;) {
    switch (n.type) {
      case AST_NODE_TYPES.ChainExpression:
      case AST_NODE_TYPES.ThisExpression:
      case AST_NODE_TYPES.Super:
        return true;
      case AST_NODE_TYPES.MemberExpression:
        n = unwrap(n.object);
        break;
      case AST_NODE_TYPES.CallExpression:
        n = unwrap(n.callee);
        break;
      default:
        return false;
    }
  }
}

/** `const o = {...}`: a user object, whose `.length` may be anything. */
function isObjectLiteralBinding(
  object: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (object.type !== AST_NODE_TYPES.Identifier) return false;
  return (
    findVariable(object.name, scope)?.defs.some(
      (d) =>
        d.node.type === AST_NODE_TYPES.VariableDeclarator &&
        d.node.init !== null &&
        unwrap(d.node.init).type === AST_NODE_TYPES.ObjectExpression,
    ) ?? false
  );
}

function findVariable(
  name: string,
  scope: TSESLint.Scope.Scope,
): TSESLint.Scope.Variable | undefined {
  for (let s: TSESLint.Scope.Scope | null = scope; s; s = s.upper) {
    const v = s.set.get(name);
    if (v) return v;
  }
  return undefined;
}

const COLLECTIONS = new Set([
  'Map',
  'Set',
  'WeakMap',
  'WeakSet',
  'ReadonlyMap',
  'ReadonlySet',
]);

/** `new Map()` / `new Set()` and friends, behind any assertion. */
function isCollectionInit(init: TSESTree.Node | null | undefined): boolean {
  const n = init ? unwrap(init) : undefined;
  return (
    n?.type === AST_NODE_TYPES.NewExpression &&
    n.callee.type === AST_NODE_TYPES.Identifier &&
    COLLECTIONS.has(n.callee.name)
  );
}

/** A `: Map<K, V>` / `: Set<T>` annotation on the binding identifier. */
function hasCollectionAnnotation(id: TSESTree.Identifier): boolean {
  const t = id.typeAnnotation?.typeAnnotation;
  return (
    t?.type === AST_NODE_TYPES.TSTypeReference &&
    t.typeName.type === AST_NODE_TYPES.Identifier &&
    COLLECTIONS.has(t.typeName.name)
  );
}

/**
 * Whether `.size` on this receiver may be a Map/Set count: a collection
 * expression, a binding initialised or annotated as one, or a name that is not
 * declared in the file (a global or an import-free snippet).
 */
function isCollectionReceiver(
  object: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (isCollectionInit(object)) return true;
  if (object.type !== AST_NODE_TYPES.Identifier) return false;
  const defs = findVariable(object.name, scope)?.defs ?? [];
  if (defs.length === 0) return true;
  return defs.some(
    (d) =>
      hasCollectionAnnotation(d.name as TSESTree.Identifier) ||
      (d.node.type === AST_NODE_TYPES.VariableDeclarator &&
        isCollectionInit(d.node.init)),
  );
}

const NUMBER_GUARDS = new Set(['isInteger', 'isSafeInteger', 'isFinite']);

/** `typeof x.length === 'number'` or `Number.isInteger(x.length)`: a plain number field. */
function isNumberGuard(
  n: TSESTree.Node,
  object: string,
  prop: string,
  text: (n: TSESTree.Node) => string,
): boolean {
  const isRead = (m: TSESTree.Node) => {
    const u = unwrap(m);
    return (
      u.type === AST_NODE_TYPES.MemberExpression &&
      propertyName(u) === prop &&
      text(u.object) === object
    );
  };
  if (n.type === AST_NODE_TYPES.BinaryExpression) {
    const [a, b] = [unwrap(n.left), unwrap(n.right)];
    const t = a.type === AST_NODE_TYPES.UnaryExpression ? a : b;
    const lit = t === a ? b : a;
    return (
      (n.operator === '===' || n.operator === '==') &&
      t.type === AST_NODE_TYPES.UnaryExpression &&
      t.operator === 'typeof' &&
      isRead(t.argument) &&
      lit.type === AST_NODE_TYPES.Literal &&
      lit.value === 'number'
    );
  }
  if (n.type !== AST_NODE_TYPES.CallExpression) return false;
  const c = n.callee;
  return (
    c.type === AST_NODE_TYPES.MemberExpression &&
    c.object.type === AST_NODE_TYPES.Identifier &&
    c.object.name === 'Number' &&
    NUMBER_GUARDS.has(propertyName(c) ?? '') &&
    n.arguments.length === 1 &&
    isRead(n.arguments[0])
  );
}

/** A sibling of `node` in an enclosing `&&` chain proves `object.prop` is a plain number. */
function hasNumberGuard(
  node: TSESTree.Node,
  object: string,
  prop: string,
  text: (n: TSESTree.Node) => string,
): boolean {
  for (
    let p = node.parent;
    p?.type === AST_NODE_TYPES.LogicalExpression && p.operator === '&&';
    p = p.parent
  )
    for (const o of [p.left, p.right]) {
      const u = unwrap(o);
      if (u !== node && isNumberGuard(u, object, prop, text)) return true;
    }
  return false;
}

const NUMERIC_GLOBALS: Record<string, Record<string, number>> = {
  Number: Number as unknown as Record<string, number>,
  Math: Math as unknown as Record<string, number>,
};

/**
 * The number `n` always evaluates to: a literal, `+`/`-` of one, an unshadowed
 * `Number.X`/`Math.X` constant, or a `const` bound to one of those.
 */
function numberValue(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  depth = 0,
): number | undefined {
  const n = unwrap(node);
  if (depth > 8) return undefined;
  switch (n.type) {
    case AST_NODE_TYPES.Literal:
      return typeof n.value === 'number' ? n.value : undefined;
    case AST_NODE_TYPES.UnaryExpression: {
      if (n.operator !== '-' && n.operator !== '+') return undefined;
      const v = numberValue(n.argument, scope, depth + 1);
      return v === undefined ? undefined : n.operator === '-' ? -v : v;
    }
    case AST_NODE_TYPES.MemberExpression: {
      if (n.object.type !== AST_NODE_TYPES.Identifier) return undefined;
      const ns = NUMERIC_GLOBALS[n.object.name];
      if (!ns || findVariable(n.object.name, scope)?.defs.length)
        return undefined;
      const key = n.computed
        ? n.property.type === AST_NODE_TYPES.Literal
          ? String(n.property.value)
          : undefined
        : (n.property as TSESTree.Identifier).name;
      const v = key === undefined ? undefined : ns[key];
      return typeof v === 'number' ? v : undefined;
    }
    case AST_NODE_TYPES.Identifier: {
      const def = findVariable(n.name, scope)?.defs[0];
      if (
        def?.node.type !== AST_NODE_TYPES.VariableDeclarator ||
        (def.parent as TSESTree.VariableDeclaration).kind !== 'const' ||
        !def.node.init
      )
        return undefined;
      return numberValue(def.node.init, scope, depth + 1);
    }
    default:
      return undefined;
  }
}

const SHAPE = new Set(['width', 'height', 'depth']);

/** `d.width && d.length < 0`: `.length` is a dimension here, not a count. */
function isShapeCheck(
  node: TSESTree.Node,
  object: string,
  text: (n: TSESTree.Node) => string,
): boolean {
  const operands: TSESTree.Node[] = [];
  for (
    let p = node.parent;
    p?.type === AST_NODE_TYPES.LogicalExpression && p.operator === '&&';
    p = p.parent
  )
    operands.push(p.left, p.right);
  return operands.some((o) => {
    const m = unwrap(o);
    return (
      m.type === AST_NODE_TYPES.MemberExpression &&
      SHAPE.has(propertyName(m) ?? '') &&
      text(m.object) === object
    );
  });
}

/**
 * `seg: { start: number; length: number }`, inline or as a type declared in this
 * file: `length` is a field of a data record, which may hold a sentinel. A type
 * with `length` alone, methods, an index signature or a base type may describe a
 * real string or array, so it stays reported.
 */
function isRecordLength(
  object: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (object.type !== AST_NODE_TYPES.Identifier) return false;
  const name = findVariable(object.name, scope)?.defs[0]?.name;
  let type: TSESTree.Node | undefined =
    name?.type === AST_NODE_TYPES.Identifier
      ? name.typeAnnotation?.typeAnnotation
      : undefined;
  if (
    type?.type === AST_NODE_TYPES.TSTypeReference &&
    type.typeName.type === AST_NODE_TYPES.Identifier
  ) {
    const defs = findVariable(type.typeName.name, scope)?.defs;
    const declaration = defs?.length === 1 ? defs[0]!.node : undefined;
    if (declaration?.type === AST_NODE_TYPES.TSTypeAliasDeclaration) {
      type = declaration.typeAnnotation;
    } else if (
      declaration?.type === AST_NODE_TYPES.TSInterfaceDeclaration &&
      declaration.extends.length === 0
    ) {
      type = declaration.body;
    }
  }
  const members =
    type?.type === AST_NODE_TYPES.TSTypeLiteral
      ? type.members
      : type?.type === AST_NODE_TYPES.TSInterfaceBody
        ? type.body
        : [];
  return (
    members.length > 1 &&
    members.every((m) => m.type === AST_NODE_TYPES.TSPropertySignature) &&
    members.some(
      (m) =>
        (m as TSESTree.TSPropertySignature).key.type ===
          AST_NODE_TYPES.Identifier &&
        ((m as TSESTree.TSPropertySignature).key as TSESTree.Identifier)
          .name === 'length' &&
        (m as TSESTree.TSPropertySignature).typeAnnotation?.typeAnnotation
          .type === AST_NODE_TYPES.TSNumberKeyword,
    )
  );
}

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-impossible-length-comparison.md';

export const noImpossibleLengthComparison = createRule<RuleOptions, MessageIds>(
  {
    name: 'no-impossible-length-comparison',
    meta: {
      interop: { runtimes: ['eslint', 'oxlint'] },
      type: 'problem',
      docs: {
        url: DOC,
        description:
          'Disallow comparing `.length` or `.size` with a number in a way that is always true or always false',
      },
      messages: {
        impossible: formatLLMMessage({
          icon: MessageIcons.WARNING,
          issueName: 'Impossible length comparison',
          description:
            '`.{{prop}}` is never negative, so this comparison is always {{result}}',
          severity: 'HIGH',
          fix: 'Compare with `=== 0` or `> 0`, or remove the dead check',
          documentationLink: DOC,
        }),
      },
      schema: [],
    },
    defaultOptions: [],

    createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
      return {
        BinaryExpression(node: TSESTree.BinaryExpression) {
          const left = unwrap(node.left);
          const right = unwrap(node.right);
          let member: TSESTree.MemberExpression;
          let other: TSESTree.Node;
          let op: string = node.operator;
          if (isLength(left)) {
            member = left;
            other = right;
          } else if (isLength(right)) {
            member = right;
            other = left;
            op = FLIP[op] ?? op;
          } else return;
          const { sourceCode } = context;
          const scope = sourceCode.getScope(node);
          const value = numberValue(other, scope);
          if (value === undefined || !Number.isFinite(value)) return;
          const receiver = unwrap(member.object);
          const prop = propertyName(member) as string;
          if (
            (prop === 'size' && !isCollectionReceiver(receiver, scope)) ||
            hasNumberGuard(node, sourceCode.getText(receiver), prop, (n) =>
              sourceCode.getText(n),
            ) ||
            isRecordLength(receiver, scope) ||
            hasUnknownReceiver(receiver) ||
            isObjectLiteralBinding(receiver, scope) ||
            isShapeCheck(node, sourceCode.getText(receiver), (n) =>
              sourceCode.getText(n),
            )
          )
            return;
          const result = fixedResult(op, value);
          if (result === null) return;
          context.report({
            node,
            messageId: 'impossible',
            data: {
              prop: propertyName(member),
              result: String(result),
            },
          });
        },
      };
    },
  },
);
