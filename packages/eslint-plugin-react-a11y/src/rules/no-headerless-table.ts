/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-headerless-table
 * A data table needs a header row or a header column made of `<th>` cells.
 * Parity: sonarjs/table-header (S5256).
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
  intrinsicName,
} from '../utils/jsx-static';
import { covers, type Grid, readGrid } from '../utils/table-grid';
import { hasAncestorElement, isStaticallyHidden } from '../utils/visibility';

type MessageIds = 'missingHeader';

type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-a11y/docs/rules/no-headerless-table.md';

function isDynamic(node: TSESTree.JSXOpeningElement, name: string): boolean {
  const attribute = findAttribute(node, name);
  return attribute !== undefined && attributeValue(attribute) === DYNAMIC;
}

/** Hidden, possibly hidden, or possibly not a data table at all. */
function isExempt(node: TSESTree.JSXOpeningElement): boolean {
  const role = findAttribute(node, 'role');
  const value = role ? attributeValue(role) : undefined;
  if (value === DYNAMIC) return true;
  const name = value?.toLowerCase();
  return name === 'presentation' || name === 'none';
}

const isHiddenHere = (node: TSESTree.JSXOpeningElement): boolean =>
  isStaticallyHidden(node) || isDynamic(node, 'aria-hidden');

/** A row made only of `<th>`, or a column that is `<th>` in every row. */
function hasHeader({ rowCount, cells }: Grid): boolean {
  const rows = Array.from({ length: rowCount }, (_, row) =>
    cells.filter((cell) => covers(cell.row, cell.rowSpan, row)),
  ).filter((row) => row.length > 0);
  if (rows.some((row) => row.every((cell) => cell.header))) return true;
  return cells.some(
    (candidate) =>
      candidate.header &&
      rows.every((row) =>
        row.some(
          (cell) =>
            cell.header &&
            covers(cell.column, cell.columnSpan, candidate.column),
        ),
      ),
  );
}

export const noHeaderlessTable = createRule<RuleOptions, MessageIds>({
  name: 'no-headerless-table',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: DOCS,
      description: 'Require data tables to have a header row or column',
      wcag: 'WCAG 1.3.1',
    },
    messages: {
      missingHeader: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Table without headers',
        description:
          'This <table> has no header row or column, so cells are read without context',
        severity: 'MEDIUM',
        fix: 'Make the first row or column <th> cells',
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
        const opening = node.openingElement;
        if (intrinsicName(opening) !== 'table') return;
        if (
          isExempt(opening) ||
          isHiddenHere(opening) ||
          hasAncestorElement(node, isHiddenHere)
        )
          return;
        // React's spellings only: the lowercase attributes are not read here.
        const grid = readGrid(node, {
          implicitRows: false,
          columnSpanNames: ['colSpan'],
          rowSpanNames: ['rowSpan'],
        });
        if (grid && !hasHeader(grid)) {
          context.report({ node: opening, messageId: 'missingHeader' });
        }
      },
    };
  },
});
