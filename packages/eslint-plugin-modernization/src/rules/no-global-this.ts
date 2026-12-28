/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'noGlobalThis';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/no-global-this.md';

export const noGlobalThis = createRule<RuleOptions, MessageIds>({
  name: 'no-global-this',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOCS,
      description: 'Disallow `this` at the top level of a script or module',
    },
    messages: {
      noGlobalThis: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Top-level this',
        description:
          '`this` here is `undefined` in a module and the global object in a script, and bundlers rewrite it',
        severity: 'MEDIUM',
        fix: 'Use `globalThis` for the global object, or name the variable',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** Does a function / class-body boundary sit between `node` and the program? */
    const insideBoundary = (node: TSESTree.Node): boolean => {
      let child: TSESTree.Node = node;
      for (
        let n: TSESTree.Node | undefined = node.parent;
        n;
        child = n, n = n.parent
      ) {
        switch (n.type) {
          case AST_NODE_TYPES.FunctionDeclaration:
          case AST_NODE_TYPES.FunctionExpression:
          case AST_NODE_TYPES.StaticBlock:
          case AST_NODE_TYPES.TSModuleBlock:
            return true;
          case AST_NODE_TYPES.ClassBody: {
            // a computed key is evaluated where the class is written, not on an instance
            const member = child as
              | TSESTree.MethodDefinition
              | TSESTree.PropertyDefinition;
            // the key precedes the value, so only its end can exclude `this`
            const inKey =
              member.computed && node.range[1] <= member.key.range[1];
            if (!inKey) return true;
          }
        }
      }
      return false;
    };

    return {
      ThisExpression(node: TSESTree.ThisExpression) {
        if (!insideBoundary(node))
          context.report({ node, messageId: 'noGlobalThis' });
      },
    };
  },
});
