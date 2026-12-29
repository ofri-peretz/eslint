/** Reports `vi.mock()` below module scope: it is hoisted, so it does not run where it is written. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { bindingOf, docsUrl, message } from '../utils/test-ast';

type MessageIds = 'nested';
const NAME = 'no-nested-vitest-mock';
const NAMES = new Set(['vi', 'vitest']);

export const noNestedVitestMock = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Require vi.mock() at module scope',
    },
    messages: {
      nested: message(
        NAME,
        'Nested vi.mock',
        'vi.mock is hoisted to the top of the file, so this placement does not do what it reads like',
        'Move it to module scope, or use vi.doMock()',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** `vi` or `vitest`: global, imported, or through a namespace import. */
    const isVitest = (node: TSESTree.Expression): boolean => {
      if (node.type === AST_NODE_TYPES.MemberExpression) {
        if (
          !NAMES.has(propertyName(node)!) ||
          node.object.type !== AST_NODE_TYPES.Identifier
        )
          return false;
        const binding = bindingOf(context.sourceCode, node.object);
        return binding.module === 'vitest' && binding.imported === '*';
      }
      if (node.type !== AST_NODE_TYPES.Identifier) return false;
      const binding = bindingOf(context.sourceCode, node);
      return (
        !binding.local &&
        NAMES.has(binding.imported) &&
        (binding.module === null || binding.module === 'vitest')
      );
    };
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'mock' ||
          !isVitest(callee.object)
        )
          return;
        if (
          node.parent.type !== AST_NODE_TYPES.ExpressionStatement ||
          node.parent.parent.type !== AST_NODE_TYPES.Program
        )
          context.report({ node: callee, messageId: 'nested' });
      },
    };
  },
});
