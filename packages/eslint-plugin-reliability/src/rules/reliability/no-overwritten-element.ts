/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-overwritten-element
 * The same element or key written twice in a row: `a[i] = x; a[i] = y;`,
 * `opts.mode = 'a'; opts.mode = 'b';`, `map.set(k, x); map.set(k, y);`.
 * The first write is lost before anything reads it; usually one of the two
 * keys was meant to differ (`a[i + 1]`).
 *
 * Reported: two adjacent statements that write the same target, where the
 * target is a plain path (`a.b[0]`, `this.x[key]`) and the second value does
 * not read the object it writes to.
 * Not reported: a first write of an empty value (`a.list = []; a.list = load()`,
 * a reset before a refill), a write straight onto `this` (`this.x = a; this.x = b`, a
 * setter may react), writes with other statements between them, targets whose path
 * holds a call or an update (`a[i++]`, `next().x`), `a[i] = a[i] + 1`, and two
 * different values written to a host setter that acts on each (`setterActsOnEach`).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'overwritten';
type RuleOptions = [];

interface Write {
  target: string;
  root: string;
  value: TSESTree.Node[];
  left?: TSESTree.MemberExpression;
}

/**
 * Host setters where the first of two different writes is not lost: CSS
 * (`el.style.display` twice forces a reflow), `location.hash` (forces
 * `hashchange`), and canvas styles, which ignore an invalid value and so keep the
 * first one. A literal second colour cannot be a runtime fallback.
 */
function setterActsOnEach(
  { object, property, computed }: TSESTree.MemberExpression,
  second: TSESTree.Node,
): boolean {
  if (computed || property.type !== AST_NODE_TYPES.Identifier) return false;
  if (property.name === 'fillStyle' || property.name === 'strokeStyle')
    return second.type !== AST_NODE_TYPES.Literal;
  const owner =
    object.type === AST_NODE_TYPES.MemberExpression
      ? propertyName(object)
      : object.type === AST_NODE_TYPES.Identifier && object.name;
  return (
    owner === 'style' || (owner === 'location' && property.name === 'hash')
  );
}

const mentions = (node: TSESTree.Node, name: string) =>
  some(
    node,
    (n) =>
      (n.type === AST_NODE_TYPES.Identifier && n.name === name) ||
      (n.type === AST_NODE_TYPES.ThisExpression && name === 'this'),
  );

// `a[i] = i++; a[i] = 0;` writes two different slots.
const changesState = (node: TSESTree.Node) =>
  some(
    node,
    (n) =>
      n.type === AST_NODE_TYPES.UpdateExpression ||
      n.type === AST_NODE_TYPES.AssignmentExpression,
  );

// `scope.items = []; scope.items = load();` resets, then refills.
const isEmptyReset = (node: TSESTree.Node) =>
  (node.type === AST_NODE_TYPES.ArrayExpression &&
    node.elements.length === 0) ||
  (node.type === AST_NODE_TYPES.ObjectExpression &&
    node.properties.length === 0) ||
  (node.type === AST_NODE_TYPES.Literal &&
    (node.value === null || node.value === ''));

/** The root name of a plain path (`a` in `a.b[c]`), or null if it is not one. */
function plainRoot(node: TSESTree.Node): string | null {
  switch (node.type) {
    case AST_NODE_TYPES.Identifier:
      return node.name;
    case AST_NODE_TYPES.ThisExpression:
      return 'this';
    case AST_NODE_TYPES.MemberExpression: {
      if (
        node.computed &&
        node.property.type !== AST_NODE_TYPES.Literal &&
        node.property.type !== AST_NODE_TYPES.Identifier
      ) {
        return null;
      }
      return plainRoot(node.object);
    }
    default:
      return null;
  }
}

function some(
  node: TSESTree.Node,
  test: (n: TSESTree.Node) => boolean,
): boolean {
  if (test(node)) return true;
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent' || key === 'loc' || key === 'range') continue;
    for (const child of Array.isArray(value) ? value : [value]) {
      if (
        child &&
        typeof child === 'object' &&
        typeof child.type === 'string' &&
        some(child as TSESTree.Node, test)
      ) {
        return true;
      }
    }
  }
  return false;
}

export const noOverwrittenElement = createRule<RuleOptions, MessageIds>({
  name: 'no-overwritten-element',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-overwritten-element.md',
      description:
        'Disallow writing the same element or key twice in a row, which loses the first write',
    },
    messages: {
      overwritten: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Overwritten element',
        description:
          '`{{target}}` is written on line {{line}} and again here before anything reads it',
        severity: 'HIGH',
        fix: 'Change one of the two keys to the one you meant, or delete the first write',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-overwritten-element.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const text = (nodes: TSESTree.Node[]) =>
      nodes
        .flatMap((n) => context.sourceCode.getTokens(n))
        // A private name's token value drops the `#`: `this.#q` is not `this.q`.
        .map((t) => (t.type === 'PrivateIdentifier' ? `#${t.value}` : t.value))
        .join('');

    function writeOf(statement: TSESTree.Node): Write | null {
      if (statement.type !== AST_NODE_TYPES.ExpressionStatement) return null;
      const expr = statement.expression;
      if (
        expr.type === AST_NODE_TYPES.AssignmentExpression &&
        expr.operator === '=' &&
        expr.left.type === AST_NODE_TYPES.MemberExpression
      ) {
        // `this.x = a; this.x = b`: a setter or proxy may react to each write.
        if (expr.left.object.type === AST_NODE_TYPES.ThisExpression)
          return null;
        const root = plainRoot(expr.left);
        return root
          ? {
              target: text([expr.left]),
              root,
              value: [expr.right],
              left: expr.left,
            }
          : null;
      }
      // map.set(key, value)
      if (
        expr.type === AST_NODE_TYPES.CallExpression &&
        expr.callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(expr.callee) === 'set' &&
        expr.arguments.length === 2
      ) {
        const [key, value] = expr.arguments;
        const root = plainRoot(expr.callee.object);
        if (
          !root ||
          (key.type !== AST_NODE_TYPES.Literal &&
            key.type !== AST_NODE_TYPES.Identifier)
        ) {
          return null;
        }
        return {
          target: `${text([expr.callee.object])}.set(${text([key])})`,
          root,
          value: [value],
        };
      }
      return null;
    }

    function checkList(statements: TSESTree.Node[]) {
      for (let i = 1; i < statements.length; i++) {
        const before = writeOf(statements[i - 1]);
        if (
          !before ||
          before.value.some(changesState) ||
          before.value.some(isEmptyReset)
        )
          continue;
        const after = writeOf(statements[i]);
        if (
          after &&
          after.target === before.target &&
          !after.value.some((v) => mentions(v, after.root)) &&
          !(
            after.left &&
            text(after.value) !== text(before.value) &&
            setterActsOnEach(after.left, after.value[0])
          )
        ) {
          context.report({
            node: statements[i],
            messageId: 'overwritten',
            data: {
              target: after.target,
              line: statements[i - 1].loc.start.line,
            },
          });
        }
      }
    }

    return {
      Program: (node: TSESTree.Program) => checkList(node.body),
      BlockStatement: (node: TSESTree.BlockStatement) => checkList(node.body),
      StaticBlock: (node: TSESTree.StaticBlock) => checkList(node.body),
      SwitchCase: (node: TSESTree.SwitchCase) => checkList(node.consequent),
    };
  },
});
