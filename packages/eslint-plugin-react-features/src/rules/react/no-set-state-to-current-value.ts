/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-set-state-to-current-value
 *
 * `setCount(count)` writes back the value the state already holds; React bails
 * out, so the update the author meant never happens.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  variableOf,
} from '@interlace/eslint-devkit';
import { statePair } from '../../utils/render-scope';

type MessageIds = 'sameValue';

export const noSetStateToCurrentValue = createRule<[], MessageIds>({
  name: 'no-set-state-to-current-value',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/no-set-state-to-current-value.md',
      description:
        'Disallow passing a state variable back to its own useState setter',
    },
    schema: [],
    messages: {
      sameValue: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'State Set To Itself',
        description: 'React ignores an update to the current value',
        severity: 'MEDIUM',
        fix: 'Pass the new value, or remove the call',
        documentationLink:
          'https://react.dev/reference/react/useState#setstate',
      }),
    },
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        const [value] = node.arguments;
        if (
          callee.type !== AST_NODE_TYPES.Identifier ||
          node.arguments.length !== 1 ||
          value.type !== AST_NODE_TYPES.Identifier
        )
          return;
        const sourceCode = context.sourceCode;
        const pair = statePair(callee, sourceCode);
        if (!pair || pair.declarator.range[0] > node.range[0]) return;
        if (variableOf(value, sourceCode)?.defs[0]?.name !== pair.state) return;
        context.report({ node, messageId: 'sameValue' });
      },
    };
  },
});
