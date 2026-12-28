/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The caller's values on a WHATWG `Request`, as a route handler reads them:
 *
 *   new URL(request.url).searchParams.get('u')
 *   request.nextUrl.searchParams.get('u')
 *   await request.json()
 *
 * `new URL(CONFIG.base).searchParams` and `await response.json()` have the
 * same shape, so the answer rests on the binding at the root: a parameter that
 * is a handler's request.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  propertyName,
  staticString,
  unwrapTypeSyntax,
  objectKeyName,
} from '@interlace/eslint-devkit';
import { bindingInit, findVariable } from './provenance';

/** The property names a destructuring takes to reach this binding. */
export function destructuredPath(name: TSESTree.Node): string[] {
  const path: string[] = [];
  let current: TSESTree.Node | undefined = name.parent;
  while (current && current.type !== AST_NODE_TYPES.VariableDeclarator) {
    if (current.type === AST_NODE_TYPES.Property) {
      // An unreadable key is its own field: never the same as another one.
      path.unshift(objectKeyName(current) ?? `[${current.range[0]}]`);
    }
    current = current.parent;
  }
  return path;
}

type SourceCode = TSESLint.SourceCode;

/**
 * The exports a Next.js route file answers requests with.
 *
 * @vocabulary Next.js route handlers
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/route
 */
const HANDLER_EXPORTS = new Set([
  'GET',
  'HEAD',
  'POST',
  'PUT',
  'DELETE',
  'PATCH',
  'OPTIONS',
]);

/** @vocabulary the Fetch standard's `Request`, and Next.js's subclass of it */
const REQUEST_TYPES = new Set(['Request', 'NextRequest']);

/** An expression as a root and the properties read off it, through locals. */
function trace(
  sourceCode: SourceCode,
  node: TSESTree.Node,
  depth = 0,
): { root: TSESTree.Node; path: string[] } {
  const root = unwrapTypeSyntax(node);
  if (root.type === AST_NODE_TYPES.MemberExpression) {
    const object = trace(sourceCode, root.object, depth);
    // An unreadable key matches none of the paths below.
    return {
      root: object.root,
      path: [...object.path, propertyName(root) ?? ''],
    };
  }
  if (root.type === AST_NODE_TYPES.Identifier && depth < 6) {
    const init = bindingInit(sourceCode, root);
    if (init !== undefined) {
      const source = trace(sourceCode, init, depth + 1);
      const { name } = findVariable(sourceCode, root)!.defs[0];
      return {
        root: source.root,
        path: [...source.path, ...destructuredPath(name)],
      };
    }
  }
  return { root, path: [] };
}

function parameterOf(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): TSESLint.Scope.Definition | undefined {
  if (node.type !== AST_NODE_TYPES.Identifier) return undefined;
  return findVariable(sourceCode, node)?.defs.find(
    (def) => def.type === 'Parameter',
  );
}

/** `export function GET`, `export const GET = …`, `export const GET = wrap(…)`. */
function isExportedHandler(fn: TSESTree.Node): boolean {
  let declared = fn;
  while (
    declared.type !== AST_NODE_TYPES.FunctionDeclaration &&
    (declared === fn || declared.type === AST_NODE_TYPES.CallExpression)
  ) {
    declared = declared.parent!;
  }
  if (
    declared.type !== AST_NODE_TYPES.FunctionDeclaration &&
    declared.type !== AST_NODE_TYPES.VariableDeclarator
  ) {
    return false;
  }
  const statement =
    declared.type === AST_NODE_TYPES.VariableDeclarator
      ? declared.parent
      : declared;
  return (
    statement.parent?.type === AST_NODE_TYPES.ExportNamedDeclaration &&
    declared.id?.type === AST_NODE_TYPES.Identifier &&
    HANDLER_EXPORTS.has(declared.id.name)
  );
}

/**
 * Is this the request parameter of a handler? Annotated as one, or the first
 * parameter of an exported route handler.
 *
 * ponytail: an untyped handler exported as `export { run as GET }` is not
 * recognised; follow the export specifier if one is ever missed.
 */
function isHandlerRequest(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): boolean {
  const parameter = parameterOf(sourceCode, node);
  if (parameter === undefined) return false;
  const type = (parameter.name as TSESTree.Identifier).typeAnnotation
    ?.typeAnnotation;
  if (type !== undefined) {
    return (
      type.type === AST_NODE_TYPES.TSTypeReference &&
      type.typeName.type === AST_NODE_TYPES.Identifier &&
      REQUEST_TYPES.has(type.typeName.name)
    );
  }
  const fn = parameter.node as TSESTree.FunctionLike;
  return fn.params[0] === parameter.name && isExportedHandler(fn);
}

function isSearchParams(sourceCode: SourceCode, node: TSESTree.Node): boolean {
  const { root, path } = trace(sourceCode, node);
  const read = path.join('.');
  // `nextUrl` is Next.js's own property: on a parameter it is proof by itself.
  if (read === 'nextUrl.searchParams') {
    return parameterOf(sourceCode, root) !== undefined;
  }
  if (
    read !== 'searchParams' ||
    root.type !== AST_NODE_TYPES.NewExpression ||
    root.callee.type !== AST_NODE_TYPES.Identifier ||
    root.callee.name !== 'URL' ||
    root.arguments.length === 0
  ) {
    return false;
  }
  const url = trace(sourceCode, root.arguments[0]);
  return url.path.join('.') === 'url' && isHandlerRequest(sourceCode, url.root);
}

/**
 * Which of the caller's fields this expression reads, or `undefined` when it is
 * not one of the three reads named at the top of this file. Two reads with the
 * same field off the same object are the same value.
 */
export function webRequestField(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): string | undefined {
  const call =
    node.type === AST_NODE_TYPES.AwaitExpression ? node.argument : node;
  if (
    call.type !== AST_NODE_TYPES.CallExpression ||
    call.callee.type !== AST_NODE_TYPES.MemberExpression
  ) {
    return undefined;
  }
  const method = propertyName(call.callee);
  const receiver = call.callee.object;
  if (method === 'json') {
    return isHandlerRequest(sourceCode, receiver) ? 'json()' : undefined;
  }
  if (method !== 'get' && method !== 'getAll') return undefined;
  if (!isSearchParams(sourceCode, receiver)) return undefined;
  // Callers join fields with dots, so the parameter's own dots are escaped.
  const name = call.arguments[0] && staticString(call.arguments[0]);
  return `?${(name ?? '').replaceAll('.', '%2E')}`;
}
