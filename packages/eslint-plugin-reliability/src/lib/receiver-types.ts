/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/** Shared by the W04 rules: what a receiver is, and a subtree search. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  getParserServices,
  getTypeOfNode,
  hasParserServices,
} from '@interlace/eslint-devkit';
import * as ts from 'typescript';

type Context = TSESLint.RuleContext<string, readonly unknown[]>;

/**
 * The symbol name of every non-nullish member of the node's type, `''` for a
 * member with no symbol. `undefined` without type information or for `any`.
 */
export function typeSymbolNames(
  context: Context,
  node: TSESTree.Node,
): string[] | undefined {
  if (!hasParserServices(context)) return undefined;
  const services = getParserServices(context);
  const checker = (services.program as ts.Program).getTypeChecker();
  const type = checker.getNonNullableType(getTypeOfNode(node, services));
  const parts = type.isUnion() ? type.types : [type];
  const names = parts.map((part) => part.getSymbol()?.getName() ?? '');
  return checker.typeToString(type) === 'any' ||
    checker.typeToString(type) === 'unknown'
    ? undefined
    : names;
}

/** Does any node in the subtree match? `skip` prunes a branch, root included. */
export function containsMatch(
  root: TSESTree.Node,
  sourceCode: Readonly<TSESLint.SourceCode>,
  match: (node: TSESTree.Node) => boolean,
  skip: (node: TSESTree.Node) => boolean = () => false,
): boolean {
  if (skip(root)) return false;
  if (match(root)) return true;
  return sourceCode.visitorKeys[root.type]!.some((key) => {
    const child = (root as unknown as Record<string, unknown>)[key];
    return (Array.isArray(child) ? child : [child]).some(
      (item: TSESTree.Node | null | undefined) =>
        !!item && containsMatch(item, sourceCode, match, skip),
    );
  });
}

/**
 * `typeSymbolNames`, but `''` for a member the default library and `@types/node`
 * never declare: a user's own `URL` is not the platform's.
 */
export function platformTypeNames(
  context: Context,
  node: TSESTree.Node,
): string[] | undefined {
  if (!hasParserServices(context)) return undefined;
  const services = getParserServices(context);
  const program = services.program as ts.Program;
  const checker = program.getTypeChecker();
  const declared = getTypeOfNode(node, services);
  const constraint = checker.getBaseConstraintOfType(declared) ?? declared;
  const type = checker.getNonNullableType(constraint);
  // An unresolved name (no DOM lib) is `any` too, but prints as the name.
  // `unknown` is tested before the strip, which turns it into `{}`.
  const nothing = ts.TypeFlags.Any | ts.TypeFlags.Unknown;
  if ((constraint.flags | type.flags) & nothing) return undefined;
  return (type.isUnion() ? type.types : [type]).map((part) => {
    const symbol = part.getSymbol();
    const platform = symbol?.declarations?.some((declaration) => {
      const file = declaration.getSourceFile();
      return (
        program.isSourceFileDefaultLibrary(file) ||
        file.fileName.includes('/node_modules/@types/node/')
      );
    });
    return platform ? symbol!.getName() : '';
  });
}
