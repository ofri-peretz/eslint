/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: max-lines-per-function
 * A function with too many lines of code. Blank and comment-only lines do not
 * count. IIFEs (module wrappers) and React components are exempt.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { codeLineCount } from '../../utils/code-lines';

type MessageIds = 'maxLinesPerFunction';
type RuleOptions = [{ maximum?: number }?];
type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

const DEFAULT_MAXIMUM = 200;

const isIife = (node: FunctionNode): boolean =>
  node.type === AST_NODE_TYPES.FunctionExpression &&
  node.parent.type === AST_NODE_TYPES.CallExpression &&
  node.parent.callee === node;

/** The name a component is declared under: `function Foo` or `const Foo =`. */
function declaredName(node: FunctionNode): string | undefined {
  if (node.type !== AST_NODE_TYPES.ArrowFunctionExpression && node.id)
    return node.id.name;
  const { parent } = node;
  return parent.type === AST_NODE_TYPES.VariableDeclarator &&
    parent.id.type === AST_NODE_TYPES.Identifier
    ? parent.id.name
    : undefined;
}

export const maxLinesPerFunction = createRule<RuleOptions, MessageIds>({
  name: 'max-lines-per-function',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-lines-per-function.md',
      description: 'Enforce a maximum number of lines of code per function',
    },
    messages: {
      maxLinesPerFunction: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Function too long',
        description:
          'This function has {{count}} lines of code, more than the {{maximum}} allowed',
        severity: 'LOW',
        fix: 'Extract parts of it into named functions',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/max-lines-per-function.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { maximum: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let maximum: number;
    let stack: FunctionNode[];
    let returnsJsx: Set<FunctionNode>;
    function exit(node: FunctionNode): void {
      stack.pop();
      if (isIife(node)) return;
      const count = codeLineCount(context.sourceCode, node.loc);
      if (count <= maximum) return;
      const name = declaredName(node);
      const arrowJsx =
        node.type === AST_NODE_TYPES.ArrowFunctionExpression &&
        node.body.type.startsWith('JSX');
      if (
        name !== undefined &&
        name[0] !== name[0].toLowerCase() &&
        (arrowJsx || returnsJsx.has(node))
      )
        return;
      context.report({
        node,
        loc: {
          start: node.loc.start,
          end: context.sourceCode.getFirstToken(node.body)!.loc.start,
        },
        messageId: 'maxLinesPerFunction',
        data: { count, maximum },
      });
    }

    const enter = (node: FunctionNode): void => {
      stack.push(node);
    };

    return {
      before() {
        maximum = context.options[0]?.maximum ?? DEFAULT_MAXIMUM;
        stack = [];
        returnsJsx = new Set();
      },
      FunctionDeclaration: enter,
      FunctionExpression: enter,
      ArrowFunctionExpression: enter,
      'FunctionDeclaration:exit': exit,
      'FunctionExpression:exit': exit,
      'ArrowFunctionExpression:exit': exit,
      ReturnStatement(node: TSESTree.ReturnStatement) {
        const owner = stack[stack.length - 1];
        if (owner && node.argument?.type.startsWith('JSX'))
          returnsJsx.add(owner);
      },
    };
  },
});
