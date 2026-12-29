/** Reports `assert.equal(user.id, user.id)`: an expression compared with itself. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { docsUrl, importsAny, message, sameTokens } from '../utils/test-ast';

type MessageIds = 'duplicate';
const NAME = 'no-self-comparison-assertion';
const CHAI = new Set(['chai']);

export const noSelfComparisonAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow assertions whose arguments repeat each other',
    },
    messages: {
      duplicate: message(
        NAME,
        'Repeated argument',
        'The same expression appears twice in this assertion, so it cannot tell right from wrong',
        'Replace one of the two with the value you expect',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      ExpressionStatement(node: TSESTree.ExpressionStatement) {
        const { sourceCode } = context;
        if (!importsAny(sourceCode.ast, CHAI)) return;
        const args: TSESTree.Node[] = [];
        let current: TSESTree.Node = node.expression;
        let should = false;
        for (;;) {
          if (current.type === AST_NODE_TYPES.CallExpression) {
            args.unshift(...current.arguments);
            current = current.callee;
          } else if (current.type === AST_NODE_TYPES.MemberExpression) {
            should ||= propertyName(current) === 'should';
            current = current.object;
          } else break;
        }
        const name =
          current.type === AST_NODE_TYPES.Identifier ? current.name : null;
        // `a.should.equal(a)`: the subject is an argument too.
        if (should && name !== 'should') args.unshift(current);
        else if (name !== 'expect' && name !== 'assert' && name !== 'should')
          return;
        for (let i = 0; i < args.length; i++) {
          if (args[i].type === AST_NODE_TYPES.Literal) continue;
          if (
            args
              .slice(i + 1)
              .some((other) => sameTokens(sourceCode, args[i], other))
          )
            context.report({ node: args[i], messageId: 'duplicate' });
        }
      },
    };
  },
});
