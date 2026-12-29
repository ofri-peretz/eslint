/** Reports `expect(x);` or `expect(x).to.be.equal;`: it looks like an assertion and checks nothing. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { chainOf, docsUrl, isExpect, message } from '../utils/test-ast';

type MessageIds = 'incomplete' | 'uncalled';
const NAME = 'no-incomplete-assertion';
const words = (text: string): Set<string> => new Set(text.split(' '));
/** Assertions that only work when called. */
const METHODS = words(
  'a an include includes contain contains equal equals eq eql eqls above gt greaterThan least gte below lt lessThan most lte within instanceof instanceOf property ownPropertyDescriptor haveOwnPropertyDescriptor lengthOf match matches string key keys throw throws Throw respondTo respondsTo satisfy satisfies closeTo approximately members oneOf change changes increase increases decrease decreases by fail toBe toEqual toStrictEqual toBeTruthy toBeFalsy toBeNull toBeUndefined toBeDefined toBeNaN toBeInstanceOf toBeGreaterThan toBeGreaterThanOrEqual toBeLessThan toBeLessThanOrEqual toBeCloseTo toContain toContainEqual toHaveLength toHaveProperty toMatch toMatchObject toHaveBeenCalled toBeCalled toHaveBeenCalledTimes toBeCalledTimes toHaveBeenCalledWith toBeCalledWith toHaveBeenLastCalledWith lastCalledWith toHaveBeenNthCalledWith nthCalledWith toHaveReturned toReturn toHaveReturnedTimes toReturnTimes toHaveReturnedWith toReturnWith toHaveLastReturnedWith lastReturnedWith toHaveNthReturnedWith nthReturnedWith toThrow toThrowError toMatchSnapshot toMatchInlineSnapshot toThrowErrorMatchingSnapshot toThrowErrorMatchingInlineSnapshot toResolve toReject toBeInTheDocument toBeVisible toBeHidden toBeDisabled toBeEnabled toBeRequired toBeInvalid toBeValid toBeEmptyDOMElement toBeChecked toHaveAttribute toHaveClass toHaveStyle toHaveValue toHaveDisplayValue toHaveFocus toHaveTextContent toHaveAccessibleName toHaveAccessibleDescription toHaveAccessibleErrorMessage toHaveErrorMessage toContainElement toContainHTML toBeAttached toBeEditable toBeInViewport toBeOK toContainText toHaveCSS toHaveId toHaveJSProperty toHaveRole toHaveText toHaveTitle toHaveURL toHaveValues strictEqual notStrictEqual deepStrictEqual notDeepStrictEqual doesNotThrow rejects doesNotReject doesNotMatch ifError',
);
/** Words that only lead to an assertion. */
const WORDS = words(
  'to be been is that which and has have with at of same but does still deep nested own ordered any all not itself resolves should',
);
const STATIC = words(
  'anything any arrayContaining objectContaining stringContaining stringMatching closeTo not',
);

export const noIncompleteAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow assertions that are never completed',
    },
    messages: {
      incomplete: message(
        NAME,
        'Incomplete assertion',
        '"{{name}}" asserts nothing by itself',
        'Finish the assertion with a matcher',
      ),
      uncalled: message(
        NAME,
        'Uncalled assertion',
        '"{{name}}" is referenced but not called',
        'Call it',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const report = (
      node: TSESTree.Node,
      messageId: MessageIds,
      name: string,
    ): void => context.report({ node, messageId, data: { name } });

    /** Does this chain belong to `expect`, `assert` or `should`? */
    function assertionChain(
      node: TSESTree.MemberExpression,
    ): 'expect' | 'other' | null {
      const chain = chainOf(node);
      if (!chain) return null;
      if (chain.root.name === 'expect') return 'expect';
      return chain.root.name === 'assert' ||
        chain.root.name === 'should' ||
        chain.names.includes('should')
        ? 'other'
        : null;
    }

    return {
      ExpressionStatement(node: TSESTree.ExpressionStatement) {
        let expression = node.expression;
        if (expression.type === AST_NODE_TYPES.AwaitExpression)
          expression = expression.argument;
        if (expression.type === AST_NODE_TYPES.CallExpression) {
          const { callee } = expression;
          if (callee.type === AST_NODE_TYPES.Identifier) {
            const [first] = expression.arguments;
            // `expect(2);` is the plan of some runners.
            const plan =
              first?.type === AST_NODE_TYPES.Literal &&
              typeof first.value === 'number';
            if (
              callee.name === 'expect' &&
              !plan &&
              isExpect(context.sourceCode, callee)
            )
              report(callee, 'incomplete', 'expect');
            return;
          }
          // `expect.anything();` builds a matcher and drops it.
          const chain = chainOf(callee);
          const last = chain?.names.at(-1);
          if (
            chain?.root.name === 'expect' &&
            callee.type === AST_NODE_TYPES.MemberExpression &&
            callee.object.type !== AST_NODE_TYPES.CallExpression &&
            last &&
            STATIC.has(last)
          )
            report(callee.property, 'incomplete', last);
          return;
        }
        if (expression.type !== AST_NODE_TYPES.MemberExpression) return;
        const name = propertyName(expression);
        const owner = assertionChain(expression);
        if (name === null || !owner) return;
        const uncalled =
          METHODS.has(name) && !(name === 'rejects' && owner === 'expect');
        if (uncalled) report(expression.property, 'uncalled', name);
        else if (WORDS.has(name) || (owner === 'expect' && STATIC.has(name)))
          report(expression.property, 'incomplete', name);
      },
    };
  },
});
