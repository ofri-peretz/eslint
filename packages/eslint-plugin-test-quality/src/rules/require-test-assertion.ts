/** Reports a test case that runs without asserting anything. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';
import { asserts } from '../utils/assertions';
import {
  type FunctionNode,
  type SourceCode,
  docsUrl,
  message,
  some,
  testCallOf,
} from '../utils/test-ast';

type MessageIds = 'noAssertion';
const NAME = 'require-test-assertion';
const ASSERTING_CALLEE =
  /^(expect(Async|TypeOf|Observable|Subscriptions)?\b|assert\b|sinon\.assert\b)|\.(should|expect)\b/;

/** The parts of the TypeScript API read here, without loading `typescript`. */
interface TsNode {
  expression?: TsNode;
  getText(): string;
  getSourceFile(): { fileName: string };
  forEachChild<T>(visit: (child: TsNode) => T | undefined): T | undefined;
  body?: TsNode;
  initializer?: TsNode;
  arguments?: unknown;
}
interface TsChecker {
  getResolvedSignature(node: TsNode): { declaration?: TsNode } | undefined;
}

/** Follow a call into a function declared in another file of the project. */
function declarationAsserts(
  checker: TsChecker,
  call: TsNode,
  seen: Set<TsNode>,
): boolean {
  const declaration = checker.getResolvedSignature(call)?.declaration;
  if (
    !declaration ||
    seen.has(declaration) ||
    declaration.getSourceFile().fileName.includes('/node_modules/')
  )
    return false;
  seen.add(declaration);
  const visit = (node: TsNode): true | undefined => {
    if (node.expression && node.arguments) {
      if (ASSERTING_CALLEE.test(node.expression.getText())) return true;
      if (declarationAsserts(checker, node, seen)) return true;
    }
    return node.forEachChild(visit);
  };
  return visit(declaration) === true;
}

/** `done(err)`, `.catch(done)`, `.then(ok, done)`: a failure fails the test. */
function reportsThroughDone(
  sourceCode: SourceCode,
  callback: FunctionNode,
): boolean {
  const [done] = callback.params;
  if (done?.type !== AST_NODE_TYPES.Identifier) return false;
  const isDone = (n: TSESTree.Node | undefined): boolean =>
    n?.type === AST_NODE_TYPES.Identifier && n.name === done.name;
  return some(sourceCode, callback.body, (node) => {
    if (node.type !== AST_NODE_TYPES.CallExpression) return false;
    if (isDone(node.callee)) return node.arguments.length > 0;
    const { callee } = node;
    if (callee.type !== AST_NODE_TYPES.MemberExpression) return false;
    const method = propertyName(callee);
    const [first, second] = node.arguments;
    if (method === 'catch') return isDone(first);
    if (method === 'then') return isDone(second);
    if (method !== 'subscribe') return false;
    return (
      isDone(second) ||
      (first?.type === AST_NODE_TYPES.ObjectExpression &&
        first.properties.some(
          (p) =>
            p.type === AST_NODE_TYPES.Property &&
            objectKeyName(p) === 'error' &&
            isDone(p.value as TSESTree.Node),
        ))
    );
  });
}

export const requireTestAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Require every test case to assert something',
    },
    messages: {
      noAssertion: message(
        NAME,
        'Test without an assertion',
        'This test passes as long as nothing throws: it checks no result',
        'Assert on the value, call or screen state the test is about',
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
        if (
          call?.kind !== 'test' ||
          !call.callback ||
          node.arguments.length < 2 ||
          call.modifiers.some(
            (m) => m === 'skip' || m === 'todo' || m === 'fixme',
          ) ||
          call.name.startsWith('x') ||
          reportsThroughDone(sourceCode, call.callback)
        )
          return;
        const services = sourceCode.parserServices as unknown as
          | {
              program?: { getTypeChecker(): TsChecker } | null;
              esTreeNodeToTSNodeMap?: Map<TSESTree.Node, TsNode>;
            }
          | undefined;
        const checker = services?.program?.getTypeChecker();
        const seen = new Set<TsNode>();
        const external = (inner: TSESTree.CallExpression): boolean => {
          const tsNode = services?.esTreeNodeToTSNodeMap?.get(inner);
          return (
            !!checker && !!tsNode && declarationAsserts(checker, tsNode, seen)
          );
        };
        if (!asserts(sourceCode, call.callback.body, external))
          context.report({ node: node.callee, messageId: 'noAssertion' });
      },
    };
  },
});
