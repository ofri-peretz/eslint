/** Reports `getBy*` or `findBy*` passed to `waitForElementToBeRemoved`. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  unwrapTypeSyntax,
  propertyName,
} from '@interlace/eslint-devkit';
import { isTestingLibrary } from '../utils/testing-library';
import { docsUrl, isFunction, message } from '../utils/test-ast';

type MessageIds = 'throwing' | 'promise';
const NAME = 'no-invalid-disappearance-query';

/** `name` written the way the property it replaces was: `.name` or `['name']`. */
const asProperty = (property: TSESTree.Node, name: string): string =>
  property.type === AST_NODE_TYPES.Identifier ? name : `'${name}'`;

export const noInvalidDisappearanceQuery = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    fixable: 'code',
    docs: {
      url: docsUrl(NAME),
      description:
        'Require queryBy* queries when waiting for an element to disappear',
    },
    messages: {
      throwing: message(
        NAME,
        'Throwing query',
        'getBy* throws its own error when the element is already gone',
        'Use the queryBy* query',
      ),
      promise: message(
        NAME,
        'Async query',
        'findBy* returns a promise, not the element that has to disappear',
        'Use the queryBy* query',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const queryOf = (node: TSESTree.Node) => {
      const call = unwrapTypeSyntax(node);
      if (
        call.type !== AST_NODE_TYPES.CallExpression ||
        call.callee.type !== AST_NODE_TYPES.MemberExpression ||
        propertyName(call.callee) === null ||
        !isTestingLibrary(context.sourceCode, call.callee.object, 'screen')
      )
        return null;
      const method = call.callee.property;
      const name = propertyName(call.callee)!;
      const kind = /^(get|find)(All)?By[A-Z]/.exec(name)?.[1];
      return kind ? { kind, method, name } : null;
    };
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const [first] = node.arguments;
        if (
          !first ||
          first.type === AST_NODE_TYPES.SpreadElement ||
          !isTestingLibrary(
            context.sourceCode,
            node.callee,
            'waitForElementToBeRemoved',
          )
        )
          return;
        let query = queryOf(first);
        // Passed directly, `getBy*` is the element itself: that is fine.
        if (query && query.kind === 'get') return;
        if (!query && isFunction(first) && !first.async && !first.generator) {
          const { body } = first;
          if (body.type !== AST_NODE_TYPES.BlockStatement)
            query = queryOf(body);
          else if (
            body.body.length === 1 &&
            body.body[0].type === AST_NODE_TYPES.ReturnStatement &&
            body.body[0].argument
          )
            query = queryOf(body.body[0].argument);
        }
        if (!query) return;
        const { kind, method, name } = query;
        context.report({
          node: method,
          messageId: kind === 'get' ? 'throwing' : 'promise',
          fix:
            kind === 'get'
              ? (fixer) =>
                  fixer.replaceText(
                    method,
                    asProperty(method, name.replace(/^get/, 'query')),
                  )
              : null,
        });
      },
    };
  },
});
