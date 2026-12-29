/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-switch-case
 * `case x:` falling straight into `default:` adds nothing. A test that can have
 * a side effect is still reported, but the case is only offered for removal when
 * the test is a plain literal, identifier or member chain. In TypeScript `case null:` and
 * `case undefined:` document a union member, so they stay.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessCase' | 'removeCase';
type RuleOptions = [];

const TS_FILE = /\.[cm]?tsx?$/;

/** Evaluating it cannot call anything. */
function isInert(node: TSESTree.Expression): boolean {
  const value = unwrapTypeSyntax(node) as TSESTree.Expression;
  switch (value.type) {
    case AST_NODE_TYPES.Literal:
    case AST_NODE_TYPES.Identifier:
      return true;
    case AST_NODE_TYPES.TemplateLiteral:
      return value.expressions.length === 0;
    case AST_NODE_TYPES.UnaryExpression:
      return value.operator !== 'delete' && isInert(value.argument);
    case AST_NODE_TYPES.MemberExpression:
      return !value.computed && isInert(value.object);
    default:
      return false;
  }
}

const isEmptyStatement = (node: TSESTree.Statement): boolean =>
  node.type === AST_NODE_TYPES.EmptyStatement ||
  (node.type === AST_NODE_TYPES.BlockStatement &&
    node.body.every(isEmptyStatement));

function isNullish(node: TSESTree.Expression): boolean {
  const value = unwrapTypeSyntax(node) as TSESTree.Expression;
  return (
    (value.type === AST_NODE_TYPES.UnaryExpression &&
      value.operator === 'void') ||
    (value.type === AST_NODE_TYPES.Literal && value.raw === 'null') ||
    (value.type === AST_NODE_TYPES.Identifier && value.name === 'undefined')
  );
}

export const noUselessSwitchCase = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-switch-case',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    hasSuggestions: true,
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-switch-case.md',
      description: 'Disallow empty cases that only fall through to `default`',
    },
    messages: {
      uselessCase: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless switch case',
        description:
          'This case falls straight through to `default`, so it changes nothing',
        severity: 'LOW',
        fix: 'Remove the case',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-switch-case.md',
      }),
      removeCase: 'Remove this case',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let isTypeScript: boolean;
    return {
      before() {
        isTypeScript = TS_FILE.test(context.physicalFilename);
      },
      SwitchStatement(statement: TSESTree.SwitchStatement) {
        const { cases } = statement;
        if (cases.length < 2 || cases[cases.length - 1].test !== null) return;

        for (let index = cases.length - 2; index >= 0; index -= 1) {
          const node = cases[index];
          const test = node.test as TSESTree.Expression;
          if (!node.consequent.every(isEmptyStatement)) break;
          if (isTypeScript && isNullish(test)) continue;

          context.report({
            node,
            loc: {
              start: node.loc.start,
              end: context.sourceCode.getTokenAfter(test)!.loc.end,
            },
            messageId: 'uselessCase',
            suggest:
              !isInert(test) ||
              context.sourceCode.getCommentsInside(node).length > 0
                ? []
                : [{ messageId: 'removeCase', fix: (f) => f.remove(node) }],
          });
        }
      },
    };
  },
});
