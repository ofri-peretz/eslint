/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  objectKeyName,
  resolveModuleBinding,
} from '@interlace/eslint-devkit';

export interface CdkName {
  /** The AWS service the construct belongs to: `ec2`, `efs`, `apigateway`. */
  service: string;
  /** The construct or enum, as exported: `Volume`, `CfnFileSystem`. */
  name: string;
  /** Anything after the name, such as `NONE` in `AuthorizationType.NONE`. */
  rest: string[];
}

/**
 * `aws-cdk-lib/aws-ec2`, `@aws-cdk/aws-ec2` and `aws-cdk-lib`'s `aws_ec2`
 * namespace are the same service spelled three ways.
 */
function serviceOf(module: string, path: string[]): [string, string[]] | null {
  const fromModule = /^(?:aws-cdk-lib\/|@aws-cdk\/)aws-([a-z0-9-]+)$/.exec(
    module,
  );
  if (fromModule) return [fromModule[1], path];
  if (module === 'aws-cdk-lib' && /^aws_[a-z0-9_]+$/.test(path[0] ?? '')) {
    return [path[0].slice('aws_'.length).replace(/_/g, '-'), path.slice(1)];
  }
  return null;
}

/** Resolve a callee or value to the CDK service and export it comes from. */
export function cdkName(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): CdkName | null {
  const binding = resolveModuleBinding(node, scope);
  if (!binding) return null;
  const resolved = serviceOf(binding.module, binding.path);
  if (!resolved || resolved[1].length === 0) return null;
  const [service, [name, ...rest]] = resolved;
  return { service, name, rest };
}

/** The props object of `new Construct(scope, id, { ... })`, when it is a literal. */
export function propsOf(
  node: TSESTree.NewExpression,
): TSESTree.ObjectExpression | null {
  const props = node.arguments[2];
  return props?.type === AST_NODE_TYPES.ObjectExpression ? props : null;
}

/** A spread may supply any property, so a rule must abstain on absence. */
export function hasSpread(object: TSESTree.ObjectExpression): boolean {
  return object.properties.some((p) => p.type === AST_NODE_TYPES.SpreadElement);
}

/** The last value written for `name`, as in the object the construct receives. */
export function propValue(
  object: TSESTree.ObjectExpression,
  name: string,
): TSESTree.Node | undefined {
  let found: TSESTree.Node | undefined;
  for (const p of object.properties) {
    if (p.type === AST_NODE_TYPES.Property && objectKeyName(p) === name) {
      found = p.value;
    }
  }
  return found;
}
