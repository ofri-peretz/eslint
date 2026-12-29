/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-broken-header-reference
 * Every id in a cell's `headers` must name a `<th>` of the same table that
 * shares a row or a column with the cell.
 * Parity: sonarjs/table-header-reference (S5260).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import {
  attributeValue,
  DYNAMIC,
  findAttribute,
  hasSpreadAttribute,
  intrinsicName,
  staticAttributeValue,
} from '../utils/jsx-static';
import { type Cell, readGrid } from '../utils/table-grid';

type MessageIds = 'unknownHeader' | 'unrelatedHeader';

type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-a11y/docs/rules/no-broken-header-reference.md';

const overlaps = (a: number, aSpan: number, b: number, bSpan: number) =>
  a < b + bSpan && b < a + aSpan;

const related = (a: Cell, b: Cell): boolean =>
  overlaps(a.row, a.rowSpan, b.row, b.rowSpan) ||
  overlaps(a.column, a.columnSpan, b.column, b.columnSpan);

function hasDynamicId({ node }: Cell): boolean {
  const id = findAttribute(node, 'id');
  return id !== undefined && attributeValue(id) === DYNAMIC;
}

export const noBrokenHeaderReference = createRule<RuleOptions, MessageIds>({
  name: 'no-broken-header-reference',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: DOCS,
      description:
        'Disallow headers attributes that do not point at a header of the cell',
      wcag: 'WCAG 1.3.1',
    },
    messages: {
      unknownHeader: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Unknown table header',
        description: 'id "{{id}}" in "headers" names no <th> of this table',
        severity: 'MEDIUM',
        fix: 'Use the id of a <th> in this table',
        documentationLink: DOCS,
        wcag: 'WCAG 1.3.1',
      }),
      unrelatedHeader: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Header of another row or column',
        description:
          'id "{{id}}" in "headers" names a header that shares no row or column with this cell',
        severity: 'MEDIUM',
        fix: "Reference a header in this cell's row or column",
        documentationLink: DOCS,
        wcag: 'WCAG 1.3.1',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      JSXElement(node: TSESTree.JSXElement) {
        if (intrinsicName(node.openingElement) !== 'table') return;
        const grid = readGrid(node, {
          implicitRows: true,
          columnSpanNames: ['colSpan', 'colspan'],
          rowSpanNames: ['rowSpan', 'rowspan'],
        });
        if (!grid) return;
        const headers = grid.cells.filter((cell) => cell.header);
        // A spread on a <th> may be what gives it the id.
        if (headers.some((cell) => hasSpreadAttribute(cell.node))) return;
        const unknowableIds = headers.some(hasDynamicId);

        for (const cell of grid.cells) {
          const attribute = findAttribute(cell.node, 'headers');
          const ids = staticAttributeValue(attribute)?.match(/\S+/g) ?? [];
          for (const id of ids) {
            const targets = headers.filter(
              (header) =>
                staticAttributeValue(findAttribute(header.node, 'id')) === id,
            );
            const messageId =
              targets.length === 0
                ? unknowableIds
                  ? null
                  : 'unknownHeader'
                : targets.some((target) => related(cell, target))
                  ? null
                  : 'unrelatedHeader';
            if (messageId) {
              context.report({
                node: attribute as TSESTree.JSXAttribute,
                messageId,
                data: { id },
              });
            }
          }
        }
      },
    };
  },
});
