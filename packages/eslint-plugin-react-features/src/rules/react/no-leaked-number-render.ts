/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-leaked-number-render
 *
 * `{items.length && <List />}` renders a literal `0`; React Native crashes on a
 * bare string or number outside <Text>. Decided by the TypeScript type of each
 * operand on the left of `&&`. Needs type information; silent without it.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  getParserServices,
  hasParserServices,
  MessageIcons,
  resolveModuleBinding,
} from '@interlace/eslint-devkit';
import type * as ts from 'typescript';

type MessageIds = 'leakedValue' | 'toBoolean';

export const noLeakedNumberRender = createRule<[], MessageIds>({
  name: 'no-leaked-number-render',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/no-leaked-number-render.md',
      description:
        'Disallow numbers (and, in React Native, strings) on the left of && in JSX',
    },
    schema: [],
    messages: {
      leakedValue: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Value Leaks Into Render',
        description: 'A falsy value on the left of && is rendered as is',
        severity: 'HIGH',
        fix: 'Convert the condition to a boolean: {!!value && <X />} or {value > 0 && <X />}',
        documentationLink:
          'https://react.dev/learn/conditional-rendering#logical-and-operator-',
      }),
      toBoolean: 'Convert the condition to a boolean',
    },
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    let services: ReturnType<typeof getParserServices>;
    let checker: ts.TypeChecker;
    let flags: typeof ts.TypeFlags;
    let reactNative = false;

    function check(node: TSESTree.Expression): void {
      if (node.type === AST_NODE_TYPES.LogicalExpression) {
        check(node.left);
        check(node.right);
        return;
      }
      const type = checker.getTypeAtLocation(
        services.esTreeNodeToTSNodeMap.get(node),
      );
      let mask = flags.NumberLike | flags.BigIntLike;
      if (reactNative) mask |= flags.StringLike;
      const leaks =
        (type.flags & mask) !== 0 ||
        (reactNative && type.getSymbol()?.name === 'String');
      if (!leaks) return;

      const sourceCode = context.sourceCode;
      context.report({
        node,
        messageId: 'leakedValue',
        suggest: [
          {
            messageId: 'toBoolean',
            fix(fixer) {
              const before = sourceCode.getTokenBefore(node);
              const after = sourceCode.getTokenAfter(node);
              const text = `!!(${sourceCode.getText(node)})`;
              return before?.value === '(' && after?.value === ')'
                ? fixer.replaceTextRange(
                    [before.range[0], after.range[1]],
                    text,
                  )
                : fixer.replaceText(node, text);
            },
          },
        ],
      });
    }

    return {
      before() {
        if (!hasParserServices(context)) return false;
        services = getParserServices(context);
        checker = services.program!.getTypeChecker();
        // Loaded here, not imported: typescript is an optional peer, and type
        // information proves it is installed. The enum differs across majors.
        flags = (require('typescript') as typeof ts).TypeFlags;
        reactNative = false;
        return true;
      },
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        if (node.source.value === 'react-native') reactNative = true;
      },
      CallExpression(node: TSESTree.CallExpression) {
        const scope = context.sourceCode.getScope(node);
        if (resolveModuleBinding(node, scope)?.module === 'react-native')
          reactNative = true;
      },
      JSXExpressionContainer(node: TSESTree.JSXExpressionContainer) {
        const expression = node.expression;
        if (
          expression.type === AST_NODE_TYPES.LogicalExpression &&
          expression.operator === '&&'
        )
          check(expression.left);
      },
    };
  },
});
