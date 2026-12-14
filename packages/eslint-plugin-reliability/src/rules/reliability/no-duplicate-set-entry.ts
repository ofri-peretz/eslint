/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-duplicate-set-entry
 * `new Set([a, b, a])` silently drops the second `a`; a repeated entry is
 * usually a typo for a different value. Reported: an entry of `new Set([...])`
 * equal to an earlier one, compared by SameValueZero for static values
 * (`0` and `-0` match, `NaN` matches `NaN`, a hole matches `undefined`) or by
 * the same reference (`foo.bar`, `foo['bar']`). Object, array and regex literals
 * and calls are always distinct and are not compared.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  followConst,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'duplicateEntry';
type RuleOptions = [];

const NONE = Symbol('none');
type Value = unknown;

export const noDuplicateSetEntry = createRule<RuleOptions, MessageIds>({
  name: 'no-duplicate-set-entry',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-duplicate-set-entry.md',
      description:
        'Disallow the same entry twice in a `new Set([...])` literal',
    },
    messages: {
      duplicateEntry: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Duplicate Set entry',
        description:
          '`{{text}}` is already in this Set, so this entry is dropped',
        severity: 'MEDIUM',
        fix: 'Remove the duplicate, or replace it with the value that was meant',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-duplicate-set-entry.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The static primitive value of `node`, or NONE. */
    function staticValue(node: TSESTree.Node): Value {
      const e = unwrapTypeSyntax(followConst(node, context.sourceCode));
      switch (e.type) {
        case AST_NODE_TYPES.Literal:
          return 'regex' in e && e.regex ? NONE : e.value;
        case AST_NODE_TYPES.TemplateLiteral:
          return e.expressions.length === 0 ? e.quasis[0].value.cooked : NONE;
        case AST_NODE_TYPES.Identifier:
          if (!isGlobalReference(e, context.sourceCode)) return NONE;
          return e.name === 'undefined'
            ? undefined
            : e.name === 'NaN'
              ? NaN
              : NONE;
        case AST_NODE_TYPES.UnaryExpression: {
          const v = staticValue(e.argument);
          if (v === NONE) return NONE;
          if (
            e.operator === '-' &&
            (typeof v === 'number' || typeof v === 'bigint')
          )
            return -v;
          if (e.operator === '!') return !v;
          if (e.operator === 'void') return undefined;
          return NONE;
        }
        case AST_NODE_TYPES.BinaryExpression: {
          if (e.left.type === AST_NODE_TYPES.PrivateIdentifier) return NONE;
          const l = staticValue(e.left);
          const r = staticValue(e.right);
          if (typeof l !== 'number' || typeof r !== 'number') return NONE;
          // ponytail: arithmetic only; strings and bit operators are left unfolded.
          const fold: Record<string, (a: number, b: number) => number> = {
            '+': (a, b) => a + b,
            '-': (a, b) => a - b,
            '*': (a, b) => a * b,
            '/': (a, b) => a / b,
            '%': (a, b) => a % b,
            '**': (a, b) => a ** b,
          };
          return fold[e.operator]?.(l, r) ?? NONE;
        }
        default:
          return NONE;
      }
    }

    /** `foo.bar`, `foo['bar']`, `this.x` as one canonical path, or undefined. */
    function referencePath(node: TSESTree.Node): string | undefined {
      const e = unwrapTypeSyntax(node);
      if (e.type === AST_NODE_TYPES.Identifier) return e.name;
      if (e.type === AST_NODE_TYPES.ThisExpression) return 'this';
      if (e.type !== AST_NODE_TYPES.MemberExpression) return undefined;
      const object = referencePath(e.object);
      const key = propertyName(e);
      return object !== undefined && key !== null
        ? `${object}.${key}`
        : undefined;
    }

    function keyOf(element: TSESTree.Node | null): string | undefined {
      if (element === null) return 'value:undefined:undefined';
      const v = staticValue(element);
      if (v !== NONE)
        return typeof v === 'number' && v === 0
          ? 'value:number:0'
          : `value:${typeof v}:${String(v)}`;
      const path = referencePath(element);
      return path === undefined ? undefined : `ref:${path}`;
    }

    return {
      NewExpression(node: TSESTree.NewExpression) {
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== 'Set' ||
          !isGlobalReference(node.callee, context.sourceCode)
        )
          return;
        const list = node.arguments[0] && unwrapTypeSyntax(node.arguments[0]);
        if (list?.type !== AST_NODE_TYPES.ArrayExpression) return;
        const seen = new Set<string>();
        for (const element of list.elements) {
          if (element?.type === AST_NODE_TYPES.SpreadElement) continue;
          const key = keyOf(element);
          if (key === undefined) continue;
          if (seen.has(key))
            context.report({
              node: element ?? list,
              messageId: 'duplicateEntry',
              data: {
                text: element
                  ? context.sourceCode.getText(element)
                  : 'undefined (a hole)',
              },
            });
          seen.add(key);
        }
      },
    };
  },
});
