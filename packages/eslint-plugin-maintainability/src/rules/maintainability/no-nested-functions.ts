/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-nested-functions
 * Functions nested deeper than the threshold (default 5 levels, test-runner callbacks excluded).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'tooDeep';
type RuleOptions = [{ threshold?: number }?];

const TEST_FUNCTIONS = new Set([
  'describe',
  'it',
  'test',
  'suite',
  'context',
  'specify',
  'before',
  'after',
  'beforeEach',
  'afterEach',
  'beforeAll',
  'afterAll',
]);

type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

/** describe(...), it.only(...), test.skip(...) and friends: the callback is scaffolding. */
const isTestCallback = (node: FunctionNode): boolean => {
  const call = node.parent;
  if (
    call?.type !== AST_NODE_TYPES.CallExpression ||
    !(call.arguments as TSESTree.Node[]).includes(node)
  )
    return false;
  const callee =
    call.callee.type === AST_NODE_TYPES.MemberExpression
      ? call.callee.object
      : call.callee;
  return (
    callee.type === AST_NODE_TYPES.Identifier && TEST_FUNCTIONS.has(callee.name)
  );
};

export const noNestedFunctions = createRule<RuleOptions, MessageIds>({
  name: 'no-nested-functions',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-nested-functions.md',
      description: 'Limit how deeply functions can be nested',
    },
    messages: {
      tooDeep: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'functions nested too deeply',
        description:
          'This function is nested deeper than the allowed number of enclosing functions',
        severity: 'MEDIUM',
        fix: 'Move the inner function out to its own scope',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-nested-functions.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { threshold: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ threshold: 5 }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    // One entry per function; test callbacks push false so they do not count.
    const stack: boolean[] = [];
    const enter = (node: FunctionNode) => {
      const counts = !isTestCallback(node);
      stack.push(counts);
      const depth = stack.filter(Boolean).length;
      if (counts && depth > (context.options[0]?.threshold ?? 5))
        context.report({ node, messageId: 'tooDeep' });
    };
    const exit = () => {
      stack.pop();
    };
    return {
      FunctionDeclaration: enter,
      FunctionExpression: enter,
      ArrowFunctionExpression: enter,
      'FunctionDeclaration:exit': exit,
      'FunctionExpression:exit': exit,
      'ArrowFunctionExpression:exit': exit,
    };
  },
});
