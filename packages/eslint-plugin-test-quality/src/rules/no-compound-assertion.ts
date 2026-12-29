/** Reports `assert(a && b)` / `expect(a || b).toBeFalsy()`: a failure does not say which operand broke. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';
import {
  type SourceCode,
  assertCallOf,
  docsUrl,
  expectationOf,
  message,
  sameTokens,
  some,
  isFunction,
} from '../utils/test-ast';

type MessageIds = 'compound';
const NAME = 'no-compound-assertion';

/** A name, `this`, or a member path of them with no calls. */
function isStable(node: TSESTree.Node): boolean {
  if (
    node.type === AST_NODE_TYPES.Identifier ||
    node.type === AST_NODE_TYPES.ThisExpression
  )
    return true;
  return (
    node.type === AST_NODE_TYPES.MemberExpression &&
    isStable(node.object) &&
    (!node.computed || node.property.type === AST_NODE_TYPES.Literal)
  );
}

const isAbsent = (node: TSESTree.Node): boolean =>
  (node.type === AST_NODE_TYPES.Literal && node.raw === 'null') ||
  (node.type === AST_NODE_TYPES.Identifier && node.name === 'undefined');

const isText = (node: TSESTree.Node): boolean => staticString(node) !== null;

/** What an operand tests for existence or type. */
function subjects(node: TSESTree.Node): TSESTree.Node[] {
  if (isStable(node)) return [node];
  if (node.type === AST_NODE_TYPES.CallExpression) {
    const { callee } = node;
    const [argument] = node.arguments;
    const predicate =
      (callee.type === AST_NODE_TYPES.Identifier &&
        /^is[A-Z_]/.test(callee.name)) ||
      (callee.type === AST_NODE_TYPES.MemberExpression &&
        callee.object.type === AST_NODE_TYPES.Identifier &&
        callee.object.name === 'Array' &&
        propertyName(callee) === 'isArray');
    return predicate && node.arguments.length === 1 && isStable(argument)
      ? [argument]
      : [];
  }
  if (node.type !== AST_NODE_TYPES.BinaryExpression) return [];
  const left = node.left as TSESTree.Expression;
  const { right, operator } = node;
  if (operator === 'instanceof') return isStable(left) ? [left] : [];
  if (operator === 'in') return isText(left) && isStable(right) ? [right] : [];
  if (operator === '!=' || operator === '!==')
    return [
      ...(isAbsent(left) && isStable(right) ? [right] : []),
      ...(isAbsent(right) && isStable(left) ? [left] : []),
    ];
  if (operator !== '==' && operator !== '===') return [];
  for (const [a, b] of [
    [left, right],
    [right, left],
  ])
    if (
      a.type === AST_NODE_TYPES.UnaryExpression &&
      a.operator === 'typeof' &&
      isText(b) &&
      isStable(a.argument)
    )
      return [a.argument];
  return [];
}

const operands = (node: TSESTree.Node): TSESTree.Node[] =>
  node.type === AST_NODE_TYPES.LogicalExpression && node.operator === '&&'
    ? [...operands(node.left), ...operands(node.right)]
    : [node];

/** `x && x.y && x.y.z`: one claim about `x`, written with guards. */
function isGuardChain(sourceCode: SourceCode, node: TSESTree.Node): boolean {
  const parts = operands(node);
  return parts
    .flatMap(subjects)
    .some((subject) =>
      parts.every((part) =>
        some(
          sourceCode,
          part,
          (child) =>
            !isFunction(child) && sameTokens(sourceCode, child, subject),
        ),
      ),
    );
}

export const noCompoundAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: docsUrl(NAME),
      description:
        'Disallow asserting several conditions in one boolean assertion',
    },
    messages: {
      compound: message(
        NAME,
        'Compound assertion',
        'A failure here does not say which condition was false',
        'Write one assertion per condition',
        'LOW',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        let actual: TSESTree.Node | null | undefined = null;
        let truthy = true;
        const assert = assertCallOf(sourceCode, node);
        if (assert && assert.library !== 'chai' && assert.method === 'ok')
          actual = node.arguments[0];
        else {
          const expectation = expectationOf(sourceCode, node);
          if (
            expectation?.matcher !== 'toBeTruthy' &&
            expectation?.matcher !== 'toBeFalsy'
          )
            return;
          actual = expectation.actual;
          truthy =
            (expectation.matcher === 'toBeTruthy') !== expectation.negated;
        }
        if (!actual) return;
        const negated =
          actual.type === AST_NODE_TYPES.UnaryExpression &&
          actual.operator === '!';
        const inner = negated
          ? (actual as TSESTree.UnaryExpression).argument
          : actual;
        if (inner.type !== AST_NODE_TYPES.LogicalExpression) return;
        // What must hold: `a && b` asserted truthy, or `a || b` asserted falsy.
        const splits = truthy !== negated ? '&&' : '||';
        if (inner.operator !== splits) return;
        if (
          truthy &&
          splits === '&&' &&
          !negated &&
          isGuardChain(sourceCode, inner)
        )
          return;
        if (
          !truthy &&
          negated &&
          splits === '&&' &&
          isGuardChain(sourceCode, inner)
        )
          return;
        context.report({ node: actual, messageId: 'compound' });
      },
    };
  },
});
