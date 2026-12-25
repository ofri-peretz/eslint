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
import { isGlobalReference } from '@interlace/eslint-devkit';
import {
  getParserServices,
  hasParserServices,
  propertyName,
} from '@interlace/eslint-devkit';
import { methodCall } from '../utils/array-calls';

type MessageIds = 'preferFromRange';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-from-range.md';

export const preferArrayFromRange = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-from-range',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `Array.from({ length })` over spreading `Array(n).keys()` to build a range.',
    },
    messages: {
      preferFromRange: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'numeric range built with keys()',
        description:
          '`[...Array(n).keys()]` builds a range through an iterator; `Array.from({ length: n }, (_, index) => index)` says so directly',
        severity: 'LOW',
        fix: 'Use `Array.from({ length: n }, (_, index) => index)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isNumberType = (node: TSESTree.Node): boolean => {
      if (!hasParserServices(context)) return false;
      const services = getParserServices(context);
      const checker = services.program?.getTypeChecker();
      const tsNode = services.esTreeNodeToTSNodeMap.get(node);
      if (!checker || !tsNode) return false;
      const type = checker.getTypeAtLocation(tsNode);
      return /^(number|-?\d[\d.e+-]*)$/.test(checker.typeToString(type));
    };

    const isNumeric = (node: TSESTree.Node): boolean => {
      switch (node.type) {
        case 'Literal':
          return (
            typeof node.value === 'number' &&
            Number.isInteger(node.value) &&
            node.value >= 0 &&
            node.value <= 4294967295
          );
        case 'BinaryExpression':
          return ['-', '*', '/', '%', '**'].includes(node.operator);
        case 'MemberExpression':
          return (
            !node.computed &&
            node.property.type === 'Identifier' &&
            propertyName(node) === 'length'
          );
        default:
          return isNumberType(node);
      }
    };

    /** `Array(n)` / `new Array(n)` with exactly one numeric argument */
    const rangeLength = (node: TSESTree.Node): TSESTree.Node | null => {
      if (
        (node.type !== 'CallExpression' && node.type !== 'NewExpression') ||
        node.callee.type !== 'Identifier' ||
        node.callee.name !== 'Array' ||
        node.arguments.length !== 1 ||
        node.arguments[0].type === 'SpreadElement' ||
        !isGlobalReference(node.callee, context.sourceCode)
      )
        return null;
      return isNumeric(node.arguments[0]) ? node.arguments[0] : null;
    };

    const keysOfRange = (node: TSESTree.Node): TSESTree.Node | null => {
      const keys = methodCall(node, ['keys']);
      if (!keys || keys.args.length > 0) return null;
      return rangeLength(keys.object);
    };

    const report = (node: TSESTree.Node, length: TSESTree.Node) => {
      const text = context.sourceCode.getText(length);
      const hasComments = context.sourceCode.getCommentsInside(node).length > 0;
      context.report({
        node,
        messageId: 'preferFromRange',
        fix: hasComments
          ? null
          : (fixer) =>
              fixer.replaceText(
                node,
                `Array.from({ length: ${text} }, (_, index) => index)`,
              ),
      });
    };

    return {
      ArrayExpression(node: TSESTree.ArrayExpression) {
        if (node.elements.length !== 1) return;
        const [spread] = node.elements;
        if (spread?.type !== 'SpreadElement') return;
        const length = keysOfRange(spread.argument);
        if (length) report(node, length);
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type !== 'MemberExpression' ||
          node.callee.object.type !== 'Identifier' ||
          node.callee.object.name !== 'Array' ||
          propertyName(node.callee) !== 'from' ||
          node.arguments.length !== 1 ||
          !isGlobalReference(node.callee.object, context.sourceCode)
        )
          return;
        const length = keysOfRange(node.arguments[0]);
        if (length) report(node, length);
      },
    };
  },
});
