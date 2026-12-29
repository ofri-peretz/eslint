/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-layout-table
 * A `<table role="presentation">` or `role="none"` says the table is only there
 * to position things. Parity: sonarjs/no-table-as-layout (S5257).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import {
  findAttribute,
  intrinsicName,
  staticAttributeValue,
} from '../utils/jsx-static';

type MessageIds = 'layoutTable';

type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-a11y/docs/rules/no-layout-table.md';

export const noLayoutTable = createRule<RuleOptions, MessageIds>({
  name: 'no-layout-table',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Disallow tables used for layout',
      wcag: 'WCAG 1.3.1',
    },
    messages: {
      layoutTable: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Table used for layout',
        description: 'role="{{role}}" marks this <table> as layout only',
        severity: 'LOW',
        fix: 'Lay the content out with CSS grid or flexbox',
        documentationLink: DOCS,
        wcag: 'WCAG 1.3.1',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        if (intrinsicName(node) !== 'table') return;
        const role = staticAttributeValue(findAttribute(node, 'role'));
        const name = role?.toLowerCase();
        if (name === 'presentation' || name === 'none') {
          context.report({ node, messageId: 'layoutTable', data: { role } });
        }
      },
    };
  },
});
