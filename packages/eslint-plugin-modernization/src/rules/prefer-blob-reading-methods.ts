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
import {
  getParserServices,
  hasParserServices,
  isAnyType,
  isUnknownType,
} from '@interlace/eslint-devkit';
import { methodCall } from '../utils/array-calls';

type MessageIds = 'preferBlobMethod';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-blob-reading-methods.md';
const NAMES = new Set(['readAsText', 'readAsArrayBuffer']);

export const preferBlobReadingMethods = createRule<RuleOptions, MessageIds>({
  name: 'prefer-blob-reading-methods',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer `Blob#text()` and `Blob#arrayBuffer()` over `FileReader#readAsText()` and `#readAsArrayBuffer()`.',
    },
    messages: {
      preferBlobMethod: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'FileReader used to read a Blob',
        description:
          '`FileReader#readAsText(blob)` and `#readAsArrayBuffer(blob)` need event wiring that `await blob.text()` and `await blob.arrayBuffer()` do not',
        severity: 'LOW',
        fix: 'Use `await blob.text()` or `await blob.arrayBuffer()`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** With types: is the receiver something other than a FileReader? */
    const provenOtherType = (node: TSESTree.Node): boolean => {
      if (!hasParserServices(context)) return false;
      const services = getParserServices(context);
      const checker = services.program!.getTypeChecker();
      const type = checker.getTypeAtLocation(
        services.esTreeNodeToTSNodeMap.get(node),
      );
      if (isAnyType(type) || isUnknownType(type)) return false;
      // every FileReader (and subclass) has readAsDataURL
      return !checker.getApparentType(type).getProperty('readAsDataURL');
    };

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const m = methodCall(node, ['readAsText', 'readAsArrayBuffer']);
        if (
          !m ||
          !NAMES.has(m.name) ||
          m.args.length !== 1 ||
          m.args[0].type === 'SpreadElement' ||
          provenOtherType(m.object)
        )
          return;
        context.report({
          node: m.member.property,
          messageId: 'preferBlobMethod',
        });
      },
    };
  },
});
