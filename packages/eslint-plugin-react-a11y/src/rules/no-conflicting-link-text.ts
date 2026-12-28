/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-conflicting-link-text
 * Two links that render together, side by side, with the same accessible name
 * must go to the same place.
 * Parity: sonarjs/links-identical-texts-different-targets (S1101).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  propertyName,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import {
  attributeValue,
  findAttribute,
  hasSpreadAttribute,
  intrinsicName,
} from '../utils/jsx-static';
import { hasAncestorElement, isStaticallyHidden } from '../utils/visibility';

type MessageIds = 'conflictingLinkText';

type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-a11y/docs/rules/no-conflicting-link-text.md';

interface Link {
  node: TSESTree.JSXElement;
  name: string;
  target: string;
}

/**
 * The static text of an attribute: `''` when it is absent or renders nothing,
 * `null` when the file cannot know it.
 */
function textOf(node: TSESTree.JSXOpeningElement, name: string): string | null {
  const attribute = findAttribute(node, name);
  if (!attribute) return '';
  const value = attributeValue(attribute);
  return typeof value === 'symbol' ? null : (value ?? '');
}

const normalize = (text: string): string =>
  text.replace(/\s+/g, ' ').trim().toLowerCase();

/** The text the children read as, or `null` when part of it cannot be known. */
function contentText(children: TSESTree.JSXChild[]): string | null {
  let text = '';
  for (const child of children) {
    const part = childText(child);
    if (part === null) return null;
    text += part;
  }
  return text;
}

function childText(child: TSESTree.JSXChild): string | null {
  switch (child.type) {
    case AST_NODE_TYPES.JSXText:
      return child.value;
    case AST_NODE_TYPES.JSXFragment:
      return contentText(child.children);
    case AST_NODE_TYPES.JSXElement:
      return elementText(child);
    case AST_NODE_TYPES.JSXExpressionContainer: {
      const e = child.expression;
      if (e.type === AST_NODE_TYPES.JSXEmptyExpression) return '';
      if (e.type === AST_NODE_TYPES.Literal) {
        return typeof e.value === 'string' || typeof e.value === 'number'
          ? String(e.value)
          : '';
      }
      if (e.type === AST_NODE_TYPES.TemplateLiteral) {
        return e.expressions.length === 0 ? e.quasis[0].value.cooked : null;
      }
      return e.type === AST_NODE_TYPES.Identifier && e.name === 'undefined'
        ? ''
        : null;
    }
    default:
      return null;
  }
}

/** A nested element's contribution to the link's name. */
function elementText(element: TSESTree.JSXElement): string | null {
  const opening = element.openingElement;
  if (isStaticallyHidden(opening)) return '';
  if (
    hasSpreadAttribute(opening) ||
    findAttribute(opening, 'children') ||
    findAttribute(opening, 'dangerouslySetInnerHTML') ||
    // A reference to another element's text, which is not read here.
    textOf(opening, 'aria-labelledby')?.trim() !== ''
  )
    return null;
  const label = textOf(opening, 'aria-label');
  if (label === null) return null;
  if (label.trim() !== '') return ` ${label} `;
  if (intrinsicName(opening) === 'img') return textOf(opening, 'alt');
  return contentText(element.children);
}

/** The link's accessible name, or `null` when it has none that can be read. */
function accessibleName(element: TSESTree.JSXElement): string | null {
  const opening = element.openingElement;
  const labelledBy = textOf(opening, 'aria-labelledby');
  if (labelledBy === null) return null;
  if (normalize(labelledBy)) return `ref:${normalize(labelledBy)}`;
  const label = textOf(opening, 'aria-label');
  if (label === null) return null;
  if (normalize(label)) return `text:${normalize(label)}`;
  if (
    findAttribute(opening, 'children') ||
    findAttribute(opening, 'dangerouslySetInnerHTML')
  )
    return null;
  const content = contentText(element.children);
  if (content === null) return null;
  const name = normalize(content) || normalize(textOf(opening, 'title') ?? '');
  return name ? `text:${name}` : null;
}

/**
 * Where an href goes: http and https are one scheme, and a fragment only counts
 * when it is a client-side route (`#/…`, `#!…`).
 */
function destination(href: string): string {
  // The base only makes relative hrefs parseable; `.invalid` never resolves.
  const base = 'https://relative.invalid/';
  if (!URL.canParse(href, base)) return href;
  const url = new URL(href, base);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return url.href;
  const route = /^#[/!]/.test(url.hash) ? url.hash : '';
  return `//${url.host}${url.pathname}${url.search}${route}`;
}

const mayBeHidden = (node: TSESTree.JSXOpeningElement): boolean =>
  hasSpreadAttribute(node) || isStaticallyHidden(node);

type FunctionNode =
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression;

const isFunctionNode = (node: TSESTree.Node): node is FunctionNode =>
  node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
  node.type === AST_NODE_TYPES.FunctionDeclaration ||
  node.type === AST_NODE_TYPES.FunctionExpression;

/** `list.map(fn)`, `list.flatMap(fn)` or `Array.from(list, fn)`. */
function mappingCall(fn: TSESTree.Node): TSESTree.CallExpression | null {
  const call = fn.parent;
  if (call?.type !== AST_NODE_TYPES.CallExpression) return null;
  const { callee } = call;
  if (callee.type !== AST_NODE_TYPES.MemberExpression) return null;
  const method = propertyName(callee);
  if (method === 'map' || method === 'flatMap') {
    return call.arguments[0] === fn ? call : null;
  }
  return method === 'from' &&
    callee.object.type === AST_NODE_TYPES.Identifier &&
    callee.object.name === 'Array' &&
    call.arguments[1] === fn
    ? call
    : null;
}

/** Whether the value of `node` ends up as a JSX child. */
function isRendered(node: TSESTree.Node): boolean {
  const parent = node.parent as TSESTree.Node;
  switch (parent.type) {
    case AST_NODE_TYPES.JSXExpressionContainer:
      return parent.parent.type !== AST_NODE_TYPES.JSXAttribute;
    case AST_NODE_TYPES.ArrayExpression:
    case AST_NODE_TYPES.TSAsExpression:
    case AST_NODE_TYPES.TSNonNullExpression:
    case AST_NODE_TYPES.TSSatisfiesExpression:
    case AST_NODE_TYPES.ChainExpression:
      return isRendered(parent);
    case AST_NODE_TYPES.SpreadElement:
      return (
        parent.parent.type === AST_NODE_TYPES.ArrayExpression &&
        isRendered(parent.parent)
      );
    case AST_NODE_TYPES.LogicalExpression:
      return (
        (parent.right === node || parent.operator !== '&&') &&
        isRendered(parent)
      );
    case AST_NODE_TYPES.ConditionalExpression:
      return parent.test !== node && isRendered(parent);
    case AST_NODE_TYPES.ArrowFunctionExpression:
      return isRenderedMapper(parent);
    case AST_NODE_TYPES.ReturnStatement: {
      let fn: TSESTree.Node = parent;
      while (!isFunctionNode(fn)) fn = fn.parent as TSESTree.Node;
      return isRenderedMapper(fn);
    }
    default:
      return false;
  }
}

function isRenderedMapper(fn: TSESTree.Node): boolean {
  const call = mappingCall(fn);
  return call !== null && isRendered(call);
}

/** A callback whose links belong to the list around the call. */
function isListCallback(fn: TSESTree.Node): boolean {
  const call = mappingCall(fn);
  if (call === null) return false;
  const callee = call.callee as TSESTree.MemberExpression;
  // `Array.from` also builds values nobody renders.
  return propertyName(callee) !== 'from' || isRendered(call);
}

/** The element, function or file whose links are read together. */
function groupOf(node: TSESTree.Node): TSESTree.Node {
  let current = node.parent as TSESTree.Node;
  while (
    current.type !== AST_NODE_TYPES.JSXElement &&
    current.type !== AST_NODE_TYPES.JSXFragment &&
    current.type !== AST_NODE_TYPES.Program
  ) {
    if (isFunctionNode(current) && !isListCallback(current)) return current;
    current = current.parent as TSESTree.Node;
  }
  return current;
}

/** Whether a statement leaves the function on every path. */
function alwaysExits(node: TSESTree.Statement): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.ReturnStatement:
    case AST_NODE_TYPES.ThrowStatement:
      return true;
    case AST_NODE_TYPES.BlockStatement:
      return node.body.some(alwaysExits);
    case AST_NODE_TYPES.IfStatement:
      return (
        node.alternate !== null &&
        alwaysExits(node.consequent) &&
        alwaysExits(node.alternate)
      );
    default:
      return false;
  }
}

/** From the file down to the node. */
function pathTo(node: TSESTree.Node): TSESTree.Node[] {
  const path: TSESTree.Node[] = [];
  for (let n: TSESTree.Node | undefined = node; n; n = n.parent)
    path.unshift(n);
  return path;
}

/** Whether no single render can contain both nodes; `first` comes first. */
function areExclusive(first: TSESTree.Node, second: TSESTree.Node): boolean {
  const a = pathTo(first);
  const b = pathTo(second);
  let depth = 0;
  while (a[depth] === b[depth]) depth++;
  const common = a[depth - 1];
  if (
    common.type === AST_NODE_TYPES.ConditionalExpression ||
    common.type === AST_NODE_TYPES.IfStatement
  ) {
    const isBranch = (node: TSESTree.Node) =>
      node === common.consequent || node === common.alternate;
    if (isBranch(a[depth]) && isBranch(b[depth])) return true;
  }
  if (common.type === AST_NODE_TYPES.SwitchStatement) {
    return (
      a[depth].type === AST_NODE_TYPES.SwitchCase &&
      b[depth].type === AST_NODE_TYPES.SwitchCase
    );
  }
  // Did reaching `first` mean the function returns before `second`?
  let leaves = false;
  for (let i = a.length - 1; i >= depth; i--) {
    const node = a[i];
    const parent = a[i - 1];
    if (isFunctionNode(node)) leaves = false;
    else if (
      node.type === AST_NODE_TYPES.ReturnStatement ||
      node.type === AST_NODE_TYPES.ThrowStatement ||
      (parent.type === AST_NODE_TYPES.IfStatement &&
        parent.test !== node &&
        alwaysExits(node as TSESTree.Statement))
    )
      leaves = true;
  }
  return leaves;
}

export const noConflictingLinkText = createRule<RuleOptions, MessageIds>({
  name: 'no-conflicting-link-text',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: DOCS,
      description:
        'Disallow sibling links that read the same but go to different places',
      wcag: 'WCAG 2.4.4',
    },
    messages: {
      conflictingLinkText: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Same link text, different destination',
        description:
          'This link reads like the one on line {{line}} but goes somewhere else',
        severity: 'MEDIUM',
        fix: 'Give each link its own text or aria-label, or point both at one destination',
        documentationLink: DOCS,
        wcag: 'WCAG 2.4.4',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let groups: Map<TSESTree.Node, Link[]>;

    return {
      before() {
        groups = new Map();
      },
      JSXElement(node: TSESTree.JSXElement) {
        const opening = node.openingElement;
        if (intrinsicName(opening) !== 'a') return;
        if (mayBeHidden(opening) || hasAncestorElement(node, mayBeHidden))
          return;
        const hrefAttribute = findAttribute(opening, 'href');
        const href = hrefAttribute ? attributeValue(hrefAttribute) : undefined;
        if (typeof href !== 'string') return;
        const name = accessibleName(node);
        if (name === null) return;

        const group = groupOf(node);
        const links = groups.get(group) ?? [];
        groups.set(group, links);
        const link = { node, name, target: destination(href) };
        const previous = [...links]
          .reverse()
          .find(
            (other) => other.name === name && !areExclusive(other.node, node),
          );
        links.push(link);
        if (previous && previous.target !== link.target) {
          context.report({
            node: opening,
            messageId: 'conflictingLinkText',
            data: { line: previous.node.loc.start.line },
          });
        }
      },
    };
  },
});
