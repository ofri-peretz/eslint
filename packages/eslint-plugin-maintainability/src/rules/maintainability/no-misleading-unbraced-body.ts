/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-misleading-unbraced-body
 * `if (c)\n  a();\n  b();` runs `b()` every time, but the indentation says it
 * belongs to the `if`. Reports the statement after an unbraced `if`, `for`,
 * `for-in`, `for-of` or `while` body when its layout makes it look like part of
 * that body.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'misleadingBody';
type RuleOptions = [];

/** The unbraced body of a statement that takes one, or null. */
const bodyOf = (statement: TSESTree.Node): TSESTree.Statement | null => {
  let body: TSESTree.Statement | null = null;
  switch (statement.type) {
    case AST_NODE_TYPES.IfStatement:
      body = statement.alternate ? null : statement.consequent;
      break;
    case AST_NODE_TYPES.ForStatement:
    case AST_NODE_TYPES.ForInStatement:
    case AST_NODE_TYPES.ForOfStatement:
    case AST_NODE_TYPES.WhileStatement:
      body = statement.body;
      break;
  }
  return body &&
    body.type !== AST_NODE_TYPES.BlockStatement &&
    body.type !== AST_NODE_TYPES.EmptyStatement
    ? body
    : null;
};

export const noMisleadingUnbracedBody = createRule<RuleOptions, MessageIds>({
  name: 'no-misleading-unbraced-body',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-misleading-unbraced-body.md',
      description:
        'Disallow a statement indented as if inside the unbraced body above it',
    },
    messages: {
      misleadingBody: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Statement looks like part of an unbraced body',
        description:
          'This statement runs after the if or loop above it, not inside it, but its layout says otherwise',
        severity: 'MEDIUM',
        fix: 'Wrap the body in braces, or align this statement with the if or loop',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-misleading-unbraced-body.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (statements: TSESTree.Node[]) => {
      for (let i = 1; i < statements.length; i++) {
        const owner = statements[i - 1];
        const next = statements[i];
        const body = bodyOf(owner);
        if (!body) continue;
        let misleading: boolean;
        if (next.loc.start.line === body.loc.end.line) {
          // Touching statements (`if(a)b();c()`) are minifier output, not a layout.
          misleading = next.range[0] > body.range[1];
        } else {
          const header = context.sourceCode.getTokenBefore(body);
          const inline = header?.loc.end.line === body.loc.start.line;
          misleading = inline
            ? next.loc.start.column > owner.loc.start.column
            : body.loc.start.column > owner.loc.start.column &&
              next.loc.start.column === body.loc.start.column;
        }
        if (misleading)
          context.report({ node: next, messageId: 'misleadingBody' });
      }
    };
    return {
      Program: (node: TSESTree.Program) => check(node.body),
      BlockStatement: (node: TSESTree.BlockStatement) => check(node.body),
      StaticBlock: (node: TSESTree.StaticBlock) => check(node.body),
      TSModuleBlock: (node: TSESTree.TSModuleBlock) => check(node.body),
      SwitchCase: (node: TSESTree.SwitchCase) => check(node.consequent),
    };
  },
});
