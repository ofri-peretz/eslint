/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/** Whether the file proves an element is not rendered to assistive technology. */
import type { TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, objectKeyName } from '@interlace/eslint-devkit';
import { findAttribute, staticAttributeValue } from './jsx-static';

/** `style={{ display: 'none' }}`, written inline. A style held in a variable is not read. */
function hasDisplayNone(node: TSESTree.JSXOpeningElement): boolean {
  const value = findAttribute(node, 'style')?.value;
  if (value?.type !== AST_NODE_TYPES.JSXExpressionContainer) return false;
  if (value.expression.type !== AST_NODE_TYPES.ObjectExpression) return false;
  return value.expression.properties.some(
    (property) =>
      property.type === AST_NODE_TYPES.Property &&
      objectKeyName(property) === 'display' &&
      property.value.type === AST_NODE_TYPES.Literal &&
      String(property.value.value).toLowerCase() === 'none',
  );
}

/** `hidden`, `aria-hidden="true"` or an inline `display: none` on this element. */
export function isStaticallyHidden(node: TSESTree.JSXOpeningElement): boolean {
  const hidden = staticAttributeValue(findAttribute(node, 'hidden'));
  return (
    (hidden !== null && hidden !== 'false') ||
    staticAttributeValue(findAttribute(node, 'aria-hidden')) === 'true' ||
    hasDisplayNone(node)
  );
}

/** Whether any enclosing JSX element satisfies `test`. */
export function hasAncestorElement(
  node: TSESTree.Node,
  test: (opening: TSESTree.JSXOpeningElement) => boolean,
): boolean {
  for (let current = node.parent; current; current = current.parent) {
    if (
      current.type === AST_NODE_TYPES.JSXElement &&
      test(current.openingElement)
    )
      return true;
  }
  return false;
}
