/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The cells of a `<table>` written in JSX, placed on the grid the browser would
 * draw. `null` when the file does not show the whole table: a component, an
 * expression or a spread may add the rows or cells that are not written.
 */
import type { TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES } from '@interlace/eslint-devkit';
import {
  attributeValue,
  findAttribute,
  hasSpreadAttribute,
  intrinsicName,
} from './jsx-static';

export interface Cell {
  node: TSESTree.JSXOpeningElement;
  header: boolean;
  row: number;
  column: number;
  rowSpan: number;
  columnSpan: number;
}

export interface Grid {
  rowCount: number;
  cells: Cell[];
}

export interface GridOptions {
  /** Cells written outside any `<tr>` form a row, as the browser's parser does. */
  implicitRows: boolean;
  columnSpanNames: readonly string[];
  rowSpanNames: readonly string[];
}

const SECTIONS = new Set(['thead', 'tbody', 'tfoot']);
const CELLS = new Set(['td', 'th']);

/** Text, comments and literal expressions add no rows or cells. */
function addsNothing(child: TSESTree.JSXChild): boolean {
  if (child.type === AST_NODE_TYPES.JSXText) return true;
  if (child.type !== AST_NODE_TYPES.JSXExpressionContainer) return false;
  const { expression } = child;
  return (
    expression.type === AST_NODE_TYPES.JSXEmptyExpression ||
    expression.type === AST_NODE_TYPES.Literal ||
    (expression.type === AST_NODE_TYPES.Identifier &&
      expression.name === 'undefined')
  );
}

/** Whether a table, section or row may get content the file does not show. */
function isOpen(element: TSESTree.JSXElement): boolean {
  const opening = element.openingElement;
  if (
    findAttribute(opening, 'children') ||
    findAttribute(opening, 'dangerouslySetInnerHTML')
  )
    return true;
  return hasSpreadAttribute(opening) && element.children.every(addsNothing);
}

function readRows(
  table: TSESTree.JSXElement,
  implicitRows: boolean,
): TSESTree.JSXElement[][] | null {
  const rows: TSESTree.JSXElement[][] = [];
  let known = true;

  const walk = (
    element: TSESTree.JSXElement | TSESTree.JSXFragment,
    row: TSESTree.JSXElement[] | null,
  ): void => {
    let loose: TSESTree.JSXElement[] | null = null;
    for (const child of element.children) {
      if (addsNothing(child)) continue;
      if (child.type === AST_NODE_TYPES.JSXFragment) {
        walk(child, row);
        continue;
      }
      const name =
        child.type === AST_NODE_TYPES.JSXElement
          ? intrinsicName(child.openingElement)
          : null;
      if (name === null) {
        known = false;
        continue;
      }
      const inner = child as TSESTree.JSXElement;
      if (CELLS.has(name)) {
        if (row) row.push(inner);
        else if (implicitRows) {
          if (!loose) rows.push((loose = []));
          loose.push(inner);
        }
      } else if (!row && (name === 'tr' || SECTIONS.has(name))) {
        loose = null;
        if (isOpen(inner)) known = false;
        if (name === 'tr') {
          const cells: TSESTree.JSXElement[] = [];
          rows.push(cells);
          walk(inner, cells);
        } else {
          walk(inner, null);
        }
      }
    }
  };

  if (isOpen(table)) return null;
  walk(table, null);
  return known ? rows : null;
}

/** A span as the HTML parser reads it; `null` when the value is not static. */
function readSpan(
  cell: TSESTree.JSXOpeningElement,
  names: readonly string[],
  max: number,
  zero: number,
): number | null {
  const attribute = names
    .map((name) => findAttribute(cell, name))
    .find((found) => found !== undefined);
  if (!attribute) return 1;
  const value = attributeValue(attribute);
  if (typeof value === 'symbol') return null;
  const parsed = Number.parseInt(value ?? '', 10);
  if (parsed === 0) return zero;
  return parsed > 0 ? Math.min(parsed, max) : 1;
}

export const covers = (start: number, span: number, index: number): boolean =>
  index >= start && index < start + span;

export function readGrid(
  table: TSESTree.JSXElement,
  options: GridOptions,
): Grid | null {
  const rows = readRows(table, options.implicitRows);
  if (rows === null) return null;
  const cells: Cell[] = [];
  for (const [row, elements] of rows.entries()) {
    let column = 0;
    for (const element of elements) {
      const node = element.openingElement;
      const columnSpan = readSpan(node, options.columnSpanNames, 1000, 1);
      // rowspan="0" spans the rest of the table.
      const rowSpan = readSpan(
        node,
        options.rowSpanNames,
        65_534,
        rows.length - row,
      );
      if (columnSpan === null || rowSpan === null) return null;
      // Skip the slots cells from earlier rows still occupy.
      let taken: Cell | undefined;
      while (
        (taken = cells.find(
          (other) =>
            covers(other.row, other.rowSpan, row) &&
            covers(other.column, other.columnSpan, column),
        ))
      ) {
        column = taken.column + taken.columnSpan;
      }
      cells.push({
        node,
        header: intrinsicName(node) === 'th',
        row,
        column,
        rowSpan,
        columnSpan,
      });
      column += columnSpan;
    }
  }
  return { rowCount: rows.length, cells };
}
