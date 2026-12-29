/** Reports a presence assertion on `queryBy*` and an absence assertion on `getBy*`. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import { isTestingLibrary } from '../utils/testing-library';
import { docsUrl, expectationOf, isFunction, message } from '../utils/test-ast';

type MessageIds = 'presence' | 'absence';
const NAME = 'no-mismatched-presence-query';
const PRESENCE = new Set(['toBeInTheDocument', 'toBeTruthy', 'toBeDefined']);
const ABSENCE = new Set(['toBeNull', 'toBeFalsy']);

/** `name` written the way the property it replaces was: `.name` or `['name']`. */
const asProperty = (property: TSESTree.Node, name: string): string =>
  property.type === AST_NODE_TYPES.Identifier ? name : `'${name}'`;

export const noMismatchedPresenceQuery = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    fixable: 'code',
    docs: {
      url: docsUrl(NAME),
      description:
        'Require getBy* to assert presence and queryBy* to assert absence',
    },
    messages: {
      presence: message(
        NAME,
        'queryBy used for presence',
        'queryBy* returns null, so the failure says nothing about the DOM',
        'Use getBy*',
      ),
      absence: message(
        NAME,
        'getBy used for absence',
        'getBy* throws before the assertion runs',
        'Use queryBy*',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const found = expectationOf(context.sourceCode, node);
        if (
          !found?.actual ||
          node.arguments.length > 0 ||
          !found.chain.every((n) => n === 'not')
        )
          return;
        let presence: boolean;
        if (PRESENCE.has(found.matcher)) presence = !found.negated;
        else if (ABSENCE.has(found.matcher)) presence = found.negated;
        else return;
        let actual = unwrapTypeSyntax(found.actual);
        // `getAllByRole('x')[0]` and `.length` still query.
        let all = false;
        if (
          actual.type === AST_NODE_TYPES.MemberExpression &&
          (propertyName(actual) === 'length' || actual.computed)
        ) {
          actual = actual.object;
          all = true;
        }
        if (
          actual.type !== AST_NODE_TYPES.CallExpression ||
          actual.callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(actual.callee) === null ||
          !isTestingLibrary(
            context.sourceCode,
            actual.callee.object,
            'screen',
            {
              namespace: false,
              subpath: false,
            },
          )
        )
          return;
        const method = actual.callee.property;
        const name = propertyName(actual.callee)!;
        const parts = /^(get|query)(All)?By[A-Z]/.exec(name);
        if (!parts || (all && !parts[2]) || presence === (parts[1] === 'get'))
          return;
        for (
          let current: TSESTree.Node = node;
          current.parent;
          current = current.parent
        )
          if (
            isFunction(current) &&
            current.parent.type === AST_NODE_TYPES.CallExpression &&
            isTestingLibrary(
              context.sourceCode,
              current.parent.callee,
              'waitFor',
            )
          )
            return;
        context.report({
          node: method,
          messageId: presence ? 'presence' : 'absence',
          fix: (fixer) =>
            fixer.replaceText(
              method,
              asProperty(
                method,
                parts[1] === 'get'
                  ? name.replace(/^get/, 'query')
                  : name.replace(/^query/, 'get'),
              ),
            ),
        });
      },
    };
  },
});
