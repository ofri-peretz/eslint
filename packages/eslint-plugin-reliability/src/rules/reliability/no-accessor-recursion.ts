/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-accessor-recursion
 * `get x() { return this.x; }` calls itself until the stack overflows, and so
 * does `set x(v) { this.x = v; }`. Reported: inside a getter, a read of the same
 * key on `this` (a plain write goes to the setter and is fine; `+=` and `++`
 * read first and are reported); inside a setter, any write to that key. A
 * nested `function` or class has its own `this` and is not followed; an arrow
 * function shares it and is.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'recursion';
type RuleOptions = [];
type Accessor = TSESTree.Property | TSESTree.MethodDefinition;

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-accessor-recursion.md';

/** A key compared by kind and spelling: `#x` is never the string key `x`. */
interface Key {
  readonly isPrivate: boolean;
  readonly name: string;
}

function keyOfAccessor(a: Accessor): Key | null {
  const k = a.key;
  if (a.computed) return null;
  if (k.type === AST_NODE_TYPES.Identifier)
    return { isPrivate: false, name: k.name };
  if (k.type === AST_NODE_TYPES.PrivateIdentifier)
    return { isPrivate: true, name: k.name };
  return null;
}

/** The key `this.<key>` or `this['key']` reads, or null for anything dynamic. */
function keyOfThisAccess(m: TSESTree.MemberExpression): Key | null {
  const member = m.property;
  if (member.type === AST_NODE_TYPES.PrivateIdentifier)
    return { isPrivate: true, name: member.name };
  const name = propertyName(m);
  return name === null ? null : { isPrivate: false, name };
}

const NO_KEY: Key = { isPrivate: false, name: '' };

const sameKey = (a: Key, b: Key): boolean =>
  a.isPrivate === b.isPrivate && a.name === b.name;

/** How `member` is used as an assignment target, or null when it is not one. */
function writeKind(
  member: TSESTree.MemberExpression,
): 'pure' | 'compound' | null {
  const p = member.parent;
  switch (p.type) {
    case AST_NODE_TYPES.AssignmentExpression:
      if (p.left !== member) return null;
      return p.operator === '=' ? 'pure' : 'compound';
    case AST_NODE_TYPES.AssignmentPattern:
      return (p.left as TSESTree.Node) === member ? 'pure' : null;
    case AST_NODE_TYPES.UpdateExpression:
      return 'compound';
    case AST_NODE_TYPES.ArrayPattern:
    case AST_NODE_TYPES.RestElement:
      return 'pure';
    case AST_NODE_TYPES.ForInStatement:
    case AST_NODE_TYPES.ForOfStatement:
      return p.left === member ? 'pure' : null;
    case AST_NODE_TYPES.Property:
      return p.value === member &&
        p.parent.type === AST_NODE_TYPES.ObjectPattern
        ? 'pure'
        : null;
    default:
      return null;
  }
}

/** `const { x } = this` reads `x` off `this` as surely as `this.x` does. */
function destructuresKey(this_: TSESTree.ThisExpression, key: Key): boolean {
  const p = this_.parent;
  return (
    p.type === AST_NODE_TYPES.VariableDeclarator &&
    p.init === this_ &&
    p.id.type === AST_NODE_TYPES.ObjectPattern &&
    p.id.properties.some((prop) => {
      if (prop.type !== AST_NODE_TYPES.Property) return false;
      const name = objectKeyName(prop);
      return name !== null && sameKey({ isPrivate: false, name }, key);
    })
  );
}

export const noAccessorRecursion = createRule<RuleOptions, MessageIds>({
  name: 'no-accessor-recursion',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow a getter that reads its own property, or a setter that writes it, on `this`',
    },
    messages: {
      recursion: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Accessor recursion',
        description:
          'This {{kind}}ter {{access}} the property it defines through `this`, so it calls itself until the stack overflows',
        severity: 'HIGH',
        fix: 'Store the value in a differently named field, such as `#{{name}}`, and read or write that',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ThisExpression(node: TSESTree.ThisExpression) {
        // The nearest function that owns this `this`: arrows pass through, a
        // class boundary (field initialiser, static block) ends the search.
        let fn: TSESTree.Node | undefined = node.parent;
        while (
          fn &&
          fn.type !== AST_NODE_TYPES.FunctionExpression &&
          fn.type !== AST_NODE_TYPES.FunctionDeclaration &&
          fn.type !== AST_NODE_TYPES.ClassBody
        )
          fn = fn.parent;
        if (fn?.type !== AST_NODE_TYPES.FunctionExpression) return;
        const accessor = fn.parent;
        if (
          (accessor.type !== AST_NODE_TYPES.Property &&
            accessor.type !== AST_NODE_TYPES.MethodDefinition) ||
          (accessor.kind !== 'get' && accessor.kind !== 'set') ||
          accessor.value !== fn
        )
          return;
        const key = keyOfAccessor(accessor);
        if (!key) return;

        const parent = node.parent;
        const access =
          parent.type === AST_NODE_TYPES.MemberExpression &&
          parent.object === node &&
          sameKey(keyOfThisAccess(parent) ?? NO_KEY, key)
            ? parent
            : null;
        const kind = access ? writeKind(access) : null;
        const recursive =
          accessor.kind === 'get'
            ? (access !== null && kind !== 'pure') || destructuresKey(node, key)
            : access !== null && kind !== null;
        if (!recursive) return;
        context.report({
          node: access ?? node,
          messageId: 'recursion',
          data: {
            kind: accessor.kind === 'get' ? 'get' : 'set',
            access: accessor.kind === 'get' ? 'reads' : 'writes',
            name: key.name,
          },
        });
      },
    };
  },
});
