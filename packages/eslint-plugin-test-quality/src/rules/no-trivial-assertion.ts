/** Reports an assertion whose result is fixed before the code under test runs. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import {
  type Assertion,
  type Predicate,
  type Style,
  callAssertionOf,
  constantOf,
  propertyAssertionOf,
} from '../utils/comparison';
import { docsUrl, message } from '../utils/test-ast';

type MessageIds = 'trivial' | 'freshIdentity' | 'freshPredicate' | 'useDeep';
const NAME = 'no-trivial-assertion';
const FRESH = new Set<string>([
  AST_NODE_TYPES.ArrayExpression,
  AST_NODE_TYPES.ObjectExpression,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.ClassExpression,
  AST_NODE_TYPES.NewExpression,
]);
const FRESH_HOLDS = new Set<Predicate>(['truthy', 'defined', 'exists']);

function holds(predicate: Predicate, value: unknown): boolean {
  switch (predicate) {
    case 'truthy':
      return !!value;
    case 'falsy':
      return !value;
    case 'true':
      return value === true;
    case 'false':
      return value === false;
    case 'defined':
      return value !== undefined;
    case 'undefined':
      return value === undefined;
    case 'null':
      return value === null;
    case 'exists':
      return value !== null && value !== undefined;
  }
}

export const noTrivialAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow assertions that always have the same result',
    },
    messages: {
      trivial: message(
        NAME,
        'Trivial assertion',
        'This assertion always passes',
        'Assert on a value the code under test produced',
      ),
      freshIdentity: message(
        NAME,
        'Identity check against a new value',
        'A value created here is never identical to any other, so the result is fixed',
        'Compare structure with {{matcher}}',
      ),
      freshPredicate: message(
        NAME,
        'Predicate on a new value',
        'The value is created here, so the result does not depend on the code under test',
        'Assert on a value the code under test produced',
      ),
      useDeep: 'Use {{matcher}}',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const isFresh = (node: TSESTree.Node): boolean =>
      FRESH.has(node.type) ||
      (node.type === AST_NODE_TYPES.Literal && 'regex' in node);

    function suggest(
      found: Assertion,
    ): TSESLint.ReportSuggestionArray<MessageIds> {
      const not = found.negated;
      const { matcher } = found;
      const names: Record<Style, string> = {
        jest: 'toEqual',
        'chai-bdd': 'eql',
        'chai-assert': not ? 'notDeepEqual' : 'deepEqual',
        node: not ? 'notDeepStrictEqual' : 'deepStrictEqual',
        cypress: not ? "'not.deep.equal'" : "'deep.equal'",
      };
      const text = names[found.style];
      return [
        {
          messageId: 'useDeep',
          data: { matcher: text },
          fix: (fixer) => fixer.replaceText(matcher, text),
        },
      ];
    }

    function check(found: Assertion | null): void {
      if (!found) return;
      const { sourceCode } = context;
      const { actual, predicate, comparison, negated } = found;
      // Every assertion without a predicate compares two values.
      const expected = found.expected as TSESTree.Node;
      if (predicate) {
        const constant = constantOf(sourceCode, actual);
        if (constant && holds(predicate, constant.value) !== negated)
          context.report({ node: actual, messageId: 'trivial' });
        else if (isFresh(actual) && FRESH_HOLDS.has(predicate) !== negated)
          context.report({ node: actual, messageId: 'freshPredicate' });
        return;
      }
      if (comparison === 'strict') {
        const fresh = [actual, expected].find(isFresh);
        if (fresh) {
          context.report({
            node: fresh,
            messageId: 'freshIdentity',
            data: {
              matcher:
                found.style === 'jest'
                  ? 'toEqual'
                  : 'a deep equality assertion',
            },
            suggest: suggest(found),
          });
          return;
        }
      }
      if (comparison === 'deep') return;
      const a = constantOf(sourceCode, actual);
      const b = constantOf(sourceCode, expected);
      if (!a || !b) return;
      const equal =
        comparison === 'loose'
          ? // oxlint-disable-next-line eqeqeq -- the text or the comparison is meant literally
            a.value == b.value
          : found.style === 'jest' || found.style === 'node'
            ? Object.is(a.value, b.value)
            : a.value === b.value;
      if (equal !== negated)
        context.report({ node: actual, messageId: 'trivial' });
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        check(callAssertionOf(context.sourceCode, node));
      },
      MemberExpression(node: TSESTree.MemberExpression) {
        check(propertyAssertionOf(context.sourceCode, node));
      },
    };
  },
});
