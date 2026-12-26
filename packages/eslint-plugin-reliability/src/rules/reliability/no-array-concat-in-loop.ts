/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-array-concat-in-loop
 * `acc = acc.concat(x)` copies every element collected so far on each pass, so
 * a loop over n items does O(n²) work and allocates n arrays. Reported: an
 * assignment `v = v.concat(...)` inside a loop, where `v` is a `let` / `var`
 * that was started as `[]` outside that loop, so the source itself proves it is
 * an array (and not a string, whose `concat` is a different method).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'concatInLoop';
type RuleOptions = [];

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-array-concat-in-loop.md';

type Loop =
  | TSESTree.ForStatement
  | TSESTree.ForInStatement
  | TSESTree.ForOfStatement
  | TSESTree.WhileStatement
  | TSESTree.DoWhileStatement;

const isLoop = (n: TSESTree.Node): n is Loop =>
  n.type === AST_NODE_TYPES.ForStatement ||
  n.type === AST_NODE_TYPES.ForInStatement ||
  n.type === AST_NODE_TYPES.ForOfStatement ||
  n.type === AST_NODE_TYPES.WhileStatement ||
  n.type === AST_NODE_TYPES.DoWhileStatement;

const isFunction = (n: TSESTree.Node): boolean =>
  n.type === AST_NODE_TYPES.FunctionDeclaration ||
  n.type === AST_NODE_TYPES.FunctionExpression ||
  n.type === AST_NODE_TYPES.ArrowFunctionExpression;

/** The closest loop around `node` that is in the same function body. */
function nearestLoop(node: TSESTree.Node): Loop | undefined {
  for (let n = node.parent; n; n = n.parent) {
    if (isFunction(n)) return undefined;
    if (isLoop(n)) return n;
  }
  return undefined;
}

const within = (inner: TSESTree.Node, outer: TSESTree.Node): boolean =>
  inner.range[0] >= outer.range[0] && inner.range[1] <= outer.range[1];

export const noArrayConcatInLoop = createRule<RuleOptions, MessageIds>({
  name: 'no-array-concat-in-loop',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow growing an array with `acc = acc.concat(...)` inside a loop, which copies it on every pass',
    },
    messages: {
      concatInLoop: formatLLMMessage({
        icon: MessageIcons.PERFORMANCE,
        issueName: 'Array concat in a loop',
        description:
          '`{{name}} = {{name}}.concat(...)` copies the whole array on every iteration, so the loop is quadratic',
        severity: 'MEDIUM',
        fix: 'Push into the array, `{{name}}.push(...items)`, or collect the pieces and flatten once with `flat()`',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        const call = unwrapTypeSyntax(node.right);
        if (
          node.operator !== '=' ||
          node.left.type !== AST_NODE_TYPES.Identifier ||
          call.type !== AST_NODE_TYPES.CallExpression ||
          call.optional ||
          call.arguments.length === 0 ||
          call.callee.type !== AST_NODE_TYPES.MemberExpression ||
          call.callee.optional ||
          propertyName(call.callee) !== 'concat'
        )
          return;
        const receiver = unwrapTypeSyntax(call.callee.object);
        if (receiver.type !== AST_NODE_TYPES.Identifier) return;

        const sourceCode = context.sourceCode;
        const variable = variableOf(node.left, sourceCode);
        const def = variable?.defs[0];
        if (
          !variable ||
          variable !== variableOf(receiver, sourceCode) ||
          variable.defs.length !== 1 ||
          def?.type !== 'Variable' ||
          def.node.id.type !== AST_NODE_TYPES.Identifier ||
          def.parent.kind === 'const'
        )
          return;
        const init = def.node.init && unwrapTypeSyntax(def.node.init);
        if (
          init?.type !== AST_NODE_TYPES.ArrayExpression ||
          init.elements.length !== 0
        )
          return;

        const loop = nearestLoop(node);
        if (!loop || within(def.node, loop.body)) return;
        context.report({
          node: call.callee.property,
          messageId: 'concatInLoop',
          data: { name: node.left.name },
        });
      },
    };
  },
});
