/** Reports chai `.throw()` / `.throw(Error)` and a catch that calls `done()` without the error. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { chainOf, docsUrl, message, some, testCallOf } from '../utils/test-ast';

type MessageIds = 'anyError' | 'swallowed';
const NAME = 'no-unspecific-exception-assertion';

export const noUnspecificExceptionAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow exception tests that accept any error',
    },
    messages: {
      anyError: message(
        NAME,
        'Any error passes',
        'A typo or a TypeError also satisfies this assertion',
        'Assert the error class or message',
      ),
      swallowed: message(
        NAME,
        'Exception ignored',
        'done() is called and the error is never looked at',
        'Pass it to done(error) or assert on it',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const insideTest = (node: TSESTree.Node): boolean => {
      for (let current = node.parent; current; current = current.parent)
        if (
          current.type === AST_NODE_TYPES.CallExpression &&
          testCallOf(context.sourceCode, current)?.kind === 'test'
        )
          return true;
      return false;
    };
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee, arguments: args } = node;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'throw' ||
          args.length > 1 ||
          (args.length === 1 &&
            !(
              args[0].type === AST_NODE_TYPES.Identifier &&
              args[0].name === 'Error'
            ))
        )
          return;
        const chain = chainOf(callee);
        if (
          !chain ||
          chain.names.includes('not') ||
          !(chain.root.name === 'expect' || chain.names.includes('should')) ||
          !insideTest(node)
        )
          return;
        context.report({ node: callee.property, messageId: 'anyError' });
      },
      'CatchClause:exit'(node: TSESTree.CatchClause) {
        const { param, body } = node;
        if (param?.type !== AST_NODE_TYPES.Identifier || !insideTest(node))
          return;
        const [variable] = context.sourceCode.getDeclaredVariables(node);
        if (
          variable.references.length === 0 &&
          some(
            context.sourceCode,
            body,
            (child) =>
              child.type === AST_NODE_TYPES.CallExpression &&
              child.callee.type === AST_NODE_TYPES.Identifier &&
              child.callee.name === 'done',
          )
        )
          context.report({ node: param, messageId: 'swallowed' });
      },
    };
  },
});
