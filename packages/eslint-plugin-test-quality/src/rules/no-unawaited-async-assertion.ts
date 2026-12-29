/** Reports an async assertion whose promise the test neither awaits nor returns. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import {
  type SourceCode,
  assertCallOf,
  bindingOf,
  chainOf,
  docsUrl,
  expectationOf,
  importsAny,
  message,
  testCallOf,
} from '../utils/test-ast';

type MessageIds = 'unawaited';
const NAME = 'no-unawaited-async-assertion';
const PLAYWRIGHT = new Set(['@playwright/test']);
const WEB_FIRST = new Set(
  'toBeAttached toBeChecked toBeDisabled toBeEditable toBeEmpty toBeEnabled toBeFocused toBeHidden toBeInViewport toBeOK toBeVisible toContainClass toContainText toHaveAccessibleDescription toHaveAccessibleName toHaveAttribute toHaveClass toHaveCount toHaveCSS toHaveId toHaveJSProperty toHaveRole toHaveScreenshot toHaveText toHaveTitle toHaveURL toHaveValue toHaveValues toMatchAriaSnapshot'.split(
    ' ',
  ),
);

/** Statements of the test body itself, not of the functions written inside it. */
function statements(node: TSESTree.Node): TSESTree.ExpressionStatement[] {
  switch (node.type) {
    case AST_NODE_TYPES.ExpressionStatement:
      return [node];
    case AST_NODE_TYPES.BlockStatement:
      return node.body.flatMap(statements);
    case AST_NODE_TYPES.IfStatement:
      return [node.consequent, node.alternate].flatMap((n) =>
        n ? statements(n) : [],
      );
    case AST_NODE_TYPES.ForStatement:
    case AST_NODE_TYPES.ForInStatement:
    case AST_NODE_TYPES.ForOfStatement:
    case AST_NODE_TYPES.WhileStatement:
    case AST_NODE_TYPES.DoWhileStatement:
    case AST_NODE_TYPES.LabeledStatement:
    case AST_NODE_TYPES.WithStatement:
      return statements(node.body);
    case AST_NODE_TYPES.SwitchStatement:
      return node.cases.flatMap((c) => c.consequent.flatMap(statements));
    case AST_NODE_TYPES.TryStatement:
      return [node.block, node.handler?.body, node.finalizer].flatMap((n) =>
        n ? statements(n) : [],
      );
    default:
      return [];
  }
}

/** What to report if this expression is a floating async assertion. */
function floating(
  sourceCode: SourceCode,
  expression: TSESTree.Expression,
): TSESTree.Node | null {
  const call =
    expression.type === AST_NODE_TYPES.ChainExpression
      ? expression.expression
      : expression;
  if (call.type !== AST_NODE_TYPES.CallExpression) return null;
  const assert = assertCallOf(sourceCode, call);
  if (assert?.method === 'rejects' || assert?.method === 'doesNotReject')
    return call.callee;
  const chain = chainOf(call.callee);
  if (chain?.root.name === 'expectAsync' && chain.names.length > 0)
    return chain.root;
  const expectation = expectationOf(sourceCode, call);
  if (!expectation) return null;
  if (expectation.async) {
    let node: TSESTree.Node = call.callee;
    while (
      node.type === AST_NODE_TYPES.MemberExpression &&
      propertyName(node) !== expectation.async
    )
      node = node.object;
    return (node as TSESTree.MemberExpression).property;
  }
  if (!WEB_FIRST.has(expectation.matcher)) return null;
  // `expectationOf` only matches an `expect` it can read as a chain.
  const { root } = chainOf(expectation.expectCall.callee)!;
  const { module, local } = bindingOf(sourceCode, root);
  const playwright =
    module === '@playwright/test' ||
    (module === null && !local && importsAny(sourceCode.ast, PLAYWRIGHT));
  return playwright ? expectation.matcherNode : null;
}

export const noUnawaitedAsyncAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Require async assertions to be awaited or returned',
    },
    messages: {
      unawaited: message(
        NAME,
        'Async assertion not awaited',
        'The test can finish before this assertion settles, so its failure is lost',
        'Add await, or return the assertion from the test',
        'HIGH',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      'CallExpression:exit'(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        const call = testCallOf(sourceCode, node);
        const callback = call?.callback;
        if (
          call?.kind !== 'test' ||
          callback?.body.type !== AST_NODE_TYPES.BlockStatement
        )
          return;
        // A `done` parameter ends the test itself. node:test passes (t, done).
        const nodeTest =
          bindingOf(sourceCode, call.root).module === 'node:test';
        const done = nodeTest
          ? callback.params.length >= 2
          : callback.params[0]?.type === AST_NODE_TYPES.Identifier;
        if (done) return;
        for (const statement of statements(callback.body)) {
          const target = floating(sourceCode, statement.expression);
          if (target) context.report({ node: target, messageId: 'unawaited' });
        }
      },
    };
  },
});
