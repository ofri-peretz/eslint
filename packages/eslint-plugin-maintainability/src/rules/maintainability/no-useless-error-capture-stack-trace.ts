/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-error-capture-stack-trace
 * In the constructor of a class that extends a built-in error, `super()`
 * already captures the stack trace with `new.target` as the top frame, so
 * `Error.captureStackTrace(this, new.target)` or
 * `Error.captureStackTrace(this, this.constructor)` repeats it.
 *
 * `Error.captureStackTrace(this, ClassName)` is deliberately not reported:
 * with a subclass of `ClassName` the frames it hides differ from the default.
 * Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessCapture';
type RuleOptions = [];

const BUILTIN_ERRORS = new Set<string>([
  'Error',
  'EvalError',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'TypeError',
  'URIError',
  'AggregateError',
  'SuppressedError',
]);

const FUNCTIONS = new Set<string>([
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
]);

const CLASSES = new Set<string>([
  AST_NODE_TYPES.ClassDeclaration,
  AST_NODE_TYPES.ClassExpression,
]);

/**
 * The class whose constructor body contains the node directly. A nested
 * function (even an arrow) can run after the constructor, so it does not count.
 */
function constructorClassOf(
  node: TSESTree.Node,
): TSESTree.ClassDeclaration | TSESTree.ClassExpression | undefined {
  for (
    let current: TSESTree.Node | undefined = node.parent;
    current;
    current = current.parent
  ) {
    if (CLASSES.has(current.type)) return undefined;
    if (!FUNCTIONS.has(current.type)) continue;
    const method = current.parent as TSESTree.Node;
    return method.type === AST_NODE_TYPES.MethodDefinition &&
      method.kind === 'constructor'
      ? method.parent.parent
      : undefined;
  }
  return undefined;
}

/** `new.target` or `this.constructor`. */
function isRuntimeClass(raw: TSESTree.Node): boolean {
  const node = unwrapTypeSyntax(raw);
  if (node.type === AST_NODE_TYPES.MetaProperty)
    return node.meta.name === 'new';
  return (
    node.type === AST_NODE_TYPES.MemberExpression &&
    !node.optional &&
    node.object.type === AST_NODE_TYPES.ThisExpression &&
    propertyName(node) === 'constructor'
  );
}

export const noUselessErrorCaptureStackTrace = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-useless-error-capture-stack-trace',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-error-capture-stack-trace.md',
      description:
        'Disallow Error.captureStackTrace(this, new.target) in the constructor of a built-in error subclass',
    },
    messages: {
      uselessCapture: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless Error.captureStackTrace',
        description:
          'The built-in error constructor already captures the stack trace for this class',
        severity: 'LOW',
        fix: 'Remove the Error.captureStackTrace call',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-error-capture-stack-trace.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'captureStackTrace' ||
          node.arguments.length !== 2 ||
          callee.object.type !== AST_NODE_TYPES.Identifier ||
          callee.object.name !== 'Error' ||
          !isGlobalReference(callee.object, context.sourceCode)
        )
          return;

        const [target, reference] = node.arguments;
        if (
          unwrapTypeSyntax(target).type !== AST_NODE_TYPES.ThisExpression ||
          !isRuntimeClass(reference)
        )
          return;

        const superClass = constructorClassOf(node)?.superClass;
        if (
          superClass?.type === AST_NODE_TYPES.Identifier &&
          BUILTIN_ERRORS.has(superClass.name) &&
          isGlobalReference(superClass, context.sourceCode)
        )
          context.report({ node, messageId: 'uselessCapture' });
      },
    };
  },
});
