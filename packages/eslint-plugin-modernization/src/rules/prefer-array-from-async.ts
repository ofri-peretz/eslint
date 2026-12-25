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
import { mentions, methodCall } from '../utils/array-calls';

type MessageIds = 'preferFromAsync';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-from-async.md';

export const preferArrayFromAsync = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-from-async',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer `Array.fromAsync()` over collecting a `for await` loop into an array by hand.',
    },
    messages: {
      preferFromAsync: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'collecting an async iterable by hand',
        description:
          '`const out = []; for await (const x of it) out.push(x)` is what `await Array.fromAsync(it)` does',
        severity: 'LOW',
        fix: 'Use `await Array.fromAsync(iterable, mapper)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ForOfStatement(node: TSESTree.ForOfStatement) {
        if (!node.await) return;
        const [declarator] =
          node.left.type === 'VariableDeclaration'
            ? node.left.declarations
            : [];
        if (
          node.left.type !== 'VariableDeclaration' ||
          node.left.declarations.length !== 1 ||
          declarator.id.type !== 'Identifier'
        )
          return;
        const only =
          node.body.type === 'BlockStatement'
            ? node.body.body.length === 1
              ? node.body.body[0]
              : null
            : node.body;
        if (only?.type !== 'ExpressionStatement') return;
        const push = methodCall(only.expression, ['push']);
        if (
          !push ||
          push.object.type !== 'Identifier' ||
          push.args.length !== 1 ||
          push.args[0].type === 'SpreadElement'
        )
          return;
        const target = push.object.name;

        const parent = node.parent;
        if (
          parent.type !== 'Program' &&
          parent.type !== 'BlockStatement' &&
          parent.type !== 'StaticBlock'
        )
          return;
        const prev = parent.body[parent.body.indexOf(node as never) - 1] as
          TSESTree.Node | undefined;
        const [decl] =
          prev?.type === 'VariableDeclaration' ? prev.declarations : [];
        if (
          prev?.type !== 'VariableDeclaration' ||
          prev.kind !== 'const' ||
          prev.declarations.length !== 1 ||
          decl.id.type !== 'Identifier' ||
          decl.id.name !== target ||
          decl.init?.type !== 'ArrayExpression' ||
          decl.init.elements.length > 0
        )
          return;
        // the array is not part of what is iterated or pushed
        if (mentions(node.right, target) || mentions(push.args[0], target))
          return;
        context.report({ node, messageId: 'preferFromAsync' });
      },
    };
  },
});
