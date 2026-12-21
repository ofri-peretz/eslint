/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: valid-promise-method-args
 * A Promise method called with the wrong number of arguments does not throw: the
 * extra argument is ignored and a missing handler silently passes the result
 * through. `p.then()` handles nothing, `p.catch(a, b)` never calls `b`,
 * `Promise.all(a, b)` never reads `b`. Reported, by argument count:
 * `Promise.resolve` / `Promise.reject` take 0 or 1, `.then` takes 1 or 2,
 * `Promise.all` / `allSettled` / `any` / `race` and `.catch` / `.finally`
 * take exactly 1. A call with a spread argument is skipped, its count being
 * unknown. An extra trailing string on `.then` / `.catch` / `.finally` is the
 * debug label RSVP and similar libraries accept, so it is not reported.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'invalidArgCount';
type RuleOptions = [];

/** Method -> [min, max, wording of the allowed count]. */
type Spec = readonly [number, number, string];
const INSTANCE = new Map<string, Spec>([
  ['then', [1, 2, '1 or 2']],
  ['catch', [1, 1, '1']],
  ['finally', [1, 1, '1']],
]);
const STATIC = new Map<string, Spec>([
  ['resolve', [0, 1, '0 or 1']],
  ['reject', [0, 1, '0 or 1']],
  ['all', [1, 1, '1']],
  ['allSettled', [1, 1, '1']],
  ['any', [1, 1, '1']],
  ['race', [1, 1, '1']],
]);

export const validPromiseMethodArgs = createRule<RuleOptions, MessageIds>({
  name: 'valid-promise-method-args',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/valid-promise-method-args.md',
      description:
        'Require the number of arguments a Promise static or instance method accepts',
    },
    messages: {
      invalidArgCount: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Promise.{{name}}() argument count',
        description:
          '`{{name}}()` takes {{expected}} argument(s) but received {{received}}; the mismatch is ignored silently',
        severity: 'MEDIUM',
        fix: 'Pass {{expected}} argument(s); chain a second `.then()` / `.catch()` for further handlers',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/valid-promise-method-args.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const name = propertyName(callee);
        if (name === null) return;
        const isPromiseStatic =
          callee.object.type === AST_NODE_TYPES.Identifier &&
          callee.object.name === 'Promise';
        const spec =
          INSTANCE.get(name) ??
          (isPromiseStatic ? STATIC.get(name) : undefined);
        if (
          !spec ||
          node.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement)
        )
          return;
        const received = node.arguments.length;
        if (received >= spec[0] && received <= spec[1]) return;
        const last = node.arguments[received - 1];
        if (
          INSTANCE.has(name) &&
          received === spec[1] + 1 &&
          (last.type === AST_NODE_TYPES.TemplateLiteral ||
            (last.type === AST_NODE_TYPES.Literal &&
              typeof last.value === 'string'))
        )
          return; // RSVP-style label
        context.report({
          node,
          messageId: 'invalidArgCount',
          data: { name, expected: spec[2], received: String(received) },
        });
      },
    };
  },
});
