/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: max-nested-calls
 * `a(b(c(d())))` is read inside-out. A call is nested when it is an argument
 * of another call; a function, class or JSX boundary starts the count again.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'tooDeep';
type RuleOptions = [{ max: number }];

const BOUNDARIES = new Set<string>([
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.ClassDeclaration,
  AST_NODE_TYPES.ClassExpression,
  AST_NODE_TYPES.JSXElement,
  AST_NODE_TYPES.JSXFragment,
  AST_NODE_TYPES.StaticBlock,
]);

export const maxNestedCalls = createRule<RuleOptions, MessageIds>({
  name: 'max-nested-calls',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-nested-calls.md',
      description: 'Limit how deep calls are nested inside call arguments',
    },
    messages: {
      tooDeep: formatLLMMessage({
        icon: MessageIcons.COMPLEXITY,
        issueName: 'Calls nested too deeply',
        description: 'Call nesting depth {{depth}} (max: {{max}})',
        severity: 'LOW',
        fix: 'Assign inner results to named variables, or chain the steps',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-nested-calls.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 1 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ max: 3 }],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>, options) {
    const check = (node: TSESTree.CallExpression | TSESTree.NewExpression) => {
      const [{ max }] = options();
      let depth = 1;
      let child: TSESTree.Node = node;
      for (
        let a: TSESTree.Node | undefined = node.parent;
        a;
        child = a, a = a.parent
      ) {
        if (BOUNDARIES.has(a.type)) break;
        if (
          (a.type === AST_NODE_TYPES.CallExpression ||
            a.type === AST_NODE_TYPES.NewExpression) &&
          (a.arguments as TSESTree.Node[]).includes(child)
        )
          depth++;
      }
      if (depth > max)
        context.report({
          node,
          messageId: 'tooDeep',
          data: { depth: String(depth), max: String(max) },
        });
    };
    return { CallExpression: check, NewExpression: check };
  },
});
