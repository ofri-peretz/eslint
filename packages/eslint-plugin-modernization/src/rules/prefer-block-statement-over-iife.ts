/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferBlock';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-block-statement-over-iife.md';

export const preferBlockStatementOverIife = createRule<RuleOptions, MessageIds>(
  {
    name: 'prefer-block-statement-over-iife',
    meta: {
      interop: { runtimes: ['eslint'] },
      type: 'suggestion',
      fixable: 'code',
      docs: {
        url: DOCS,
        description:
          'Prefer a block statement over an immediately invoked function expression that only scopes variables.',
      },
      messages: {
        preferBlock: formatLLMMessage({
          icon: MessageIcons.INFO,
          issueName: 'IIFE used only for block scope',
          description:
            '`(() => { … })()` creates a function only to get a scope; a block statement has block-scoped `let`/`const` already',
          severity: 'LOW',
          fix: 'Replace the IIFE with a plain `{ … }` block',
          documentationLink: DOCS,
        }),
      },
      schema: [],
    },
    defaultOptions: [],

    createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
      const isFunction = (n: TSESTree.Node) =>
        n.type === 'FunctionExpression' ||
        n.type === 'ArrowFunctionExpression' ||
        n.type === 'FunctionDeclaration';

      /** Does `node` or a descendant match? Does not look inside nodes `stop` accepts. */
      const some = (
        node: TSESTree.Node,
        test: (n: TSESTree.Node) => boolean,
        stop: (n: TSESTree.Node) => boolean,
      ): boolean => {
        if (test(node)) return true;
        if (stop(node)) return false;
        for (const key of Object.keys(node)) {
          if (key === 'parent') continue;
          const v = (node as unknown as Record<string, unknown>)[key];
          for (const k of Array.isArray(v) ? v : [v]) {
            const type = (k as { type?: unknown } | null | undefined)?.type;
            if (
              typeof type === 'string' &&
              some(k as TSESTree.Node, test, stop)
            )
              return true;
          }
        }
        return false;
      };

      /** `eval(x)`, not `eval?.(x)` or `(eval as any)(x)`. */
      const isDirectEval = (n: TSESTree.Node) =>
        n.type === 'CallExpression' &&
        !n.optional &&
        n.callee.type === 'Identifier' &&
        n.callee.name === 'eval';

      /** `this`, `new.target` or `arguments` that belong to the function itself. */
      const isContextUse = (n: TSESTree.Node) =>
        n.type === 'ThisExpression' ||
        (n.type === 'MetaProperty' && n.meta.name === 'new') ||
        (n.type === 'Identifier' &&
          n.name === 'arguments' &&
          !(
            n.parent.type === 'MemberExpression' &&
            n.parent.property === n &&
            !n.parent.computed
          ) &&
          !(
            n.parent.type === 'Property' &&
            n.parent.key === n &&
            !n.parent.shorthand
          ));

      return {
        ExpressionStatement(node: TSESTree.ExpressionStatement) {
          const call = node.expression;
          if (
            call.type !== 'CallExpression' ||
            call.optional ||
            call.arguments.length > 0
          )
            return;
          const fn = call.callee;
          if (
            (fn.type !== 'FunctionExpression' &&
              fn.type !== 'ArrowFunctionExpression') ||
            fn.async ||
            fn.generator ||
            fn.params.length > 0 ||
            fn.body.type !== 'BlockStatement' ||
            (fn.type === 'FunctionExpression' && fn.id) ||
            fn.typeParameters
          )
            return;
          const body = fn.body;
          const [first] = body.body;
          if (first?.type === 'ExpressionStatement' && first.directive) return;
          if (
            fn.type === 'FunctionExpression' &&
            some(
              body,
              isContextUse,
              (n) =>
                n.type === 'FunctionExpression' ||
                n.type === 'FunctionDeclaration',
            )
          )
            return;
          // a function declaration in a block is only block-scoped outside sloppy scripts
          const script = context.sourceCode.ast.sourceType === 'script';
          if (
            some(
              body,
              (n) =>
                n.type === 'ReturnStatement' ||
                (script && n.type === 'FunctionDeclaration') ||
                (n.type === 'VariableDeclaration' && n.kind === 'var') ||
                isDirectEval(n),
              isFunction,
            )
          )
            return;
          const hasComments = context.sourceCode
            .getCommentsInside(node)
            .some(
              (c) => c.range[0] < body.range[0] || c.range[1] > body.range[1],
            );
          context.report({
            node: call,
            messageId: 'preferBlock',
            fix: hasComments
              ? null
              : (fixer) =>
                  fixer.replaceText(node, context.sourceCode.getText(body)),
          });
        },
      };
    },
  },
);
