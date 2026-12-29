/** Reports `expect(a === b).toBe(true)` and friends: a failure only says "false is not true". */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';
import { type Assertion, callAssertionOf } from '../utils/comparison';
import {
  bindingOf,
  chainOf,
  docsUrl,
  expectationOf,
  message,
  resolveValue,
} from '../utils/test-ast';

type MessageIds = 'specific' | 'replace';
const NAME = 'prefer-specific-assertion';
interface Matcher {
  jest: string;
  chai: string;
  assert: string;
  notAssert: string;
}
const matcher = (
  jest: string,
  chai: string,
  assert: string,
  notAssert = '',
): Matcher => ({
  jest,
  chai,
  assert,
  notAssert,
});
const MATCHERS = {
  null: matcher('toBeNull', 'be.null', 'isNull', 'isNotNull'),
  undefined: matcher(
    'toBeUndefined',
    'be.undefined',
    'isUndefined',
    'isDefined',
  ),
  defined: matcher(
    'toBeDefined',
    'not.be.undefined',
    'isDefined',
    'isUndefined',
  ),
  nan: matcher('toBeNaN', 'be.NaN', 'isNaN', 'isNotNaN'),
  length: matcher('toHaveLength', 'have.lengthOf', 'lengthOf'),
  equal: matcher('toBe', 'equal', 'strictEqual', 'notStrictEqual'),
  instance: matcher(
    'toBeInstanceOf',
    'be.instanceOf',
    'instanceOf',
    'notInstanceOf',
  ),
  include: matcher('toContain', 'include', 'include', 'notInclude'),
};
const ORDER: Record<string, Matcher> = {
  '>': matcher('toBeGreaterThan', 'be.above', 'isAbove'),
  '>=': matcher('toBeGreaterThanOrEqual', 'be.at.least', 'isAtLeast'),
  '<': matcher('toBeLessThan', 'be.below', 'isBelow'),
  '<=': matcher('toBeLessThanOrEqual', 'be.at.most', 'isAtMost'),
};
const INVERSE: Record<string, string> = {
  '>': '<=',
  '>=': '<',
  '<': '>=',
  '<=': '>',
};
const STATES: Record<string, [string, string]> = {
  isVisible: ['toBeVisible', 'toBeHidden'],
  isHidden: ['toBeHidden', 'toBeVisible'],
  isEnabled: ['toBeEnabled', 'toBeDisabled'],
  isDisabled: ['toBeDisabled', 'toBeEnabled'],
  isChecked: ['toBeChecked', 'not.toBeChecked'],
};
const VALUES: Record<string, string> = {
  count: 'toHaveCount',
  inputValue: 'toHaveValue',
  textContent: 'toHaveText',
  innerText: 'toHaveText',
};
const FACTORIES = new Set(
  'getByRole getByText getByLabel getByPlaceholder getByAltText getByTitle getByTestId locator frameLocator'.split(
    ' ',
  ),
);
const SAFE_RECEIVERS = new Set<string>([
  AST_NODE_TYPES.Identifier,
  AST_NODE_TYPES.MemberExpression,
  AST_NODE_TYPES.CallExpression,
  AST_NODE_TYPES.ThisExpression,
]);
/* Without types, only a name can say what a value is. */
const STRINGY = /(?:text|string|message|content|html)$/i;
const NUMERIC =
  /(?:amount|count|delta|depth|diff|duration|elapsed|height|index|length|level|limit|number|price|score|size|total|width)$/i;
const DATEY = /(?:date|time|timestamp)$/i;

const nameOf = (node: TSESTree.Node): string =>
  node.type === AST_NODE_TYPES.Identifier
    ? node.name
    : node.type === AST_NODE_TYPES.MemberExpression
      ? (propertyName(node) ?? '')
      : '';
const isNumeric = (node: TSESTree.Node): boolean => {
  if (node.type === AST_NODE_TYPES.Literal)
    return typeof node.value === 'number' || typeof node.value === 'bigint';
  if (node.type === AST_NODE_TYPES.UnaryExpression)
    return /^[+-]$/.test(node.operator) && isNumeric(node.argument);
  const name = nameOf(node);
  return NUMERIC.test(name) && !STRINGY.test(name) && !DATEY.test(name);
};
const isString = (node: TSESTree.Node): boolean =>
  staticString(node) !== null ||
  (node.type === AST_NODE_TYPES.Identifier && STRINGY.test(node.name));
const isLength = (node: TSESTree.Node): node is TSESTree.MemberExpression =>
  node.type === AST_NODE_TYPES.MemberExpression &&
  propertyName(node) === 'length';
const nullishOf = (node: TSESTree.Node): 'null' | 'undefined' | null => {
  if (node.type === AST_NODE_TYPES.Literal && node.raw === 'null')
    return 'null';
  return node.type === AST_NODE_TYPES.Identifier && node.name === 'undefined'
    ? 'undefined'
    : null;
};
const isNaNValue = (node: TSESTree.Node): boolean =>
  (node.type === AST_NODE_TYPES.Identifier && node.name === 'NaN') ||
  (node.type === AST_NODE_TYPES.MemberExpression &&
    nameOf(node) === 'NaN' &&
    nameOf(node.object) === 'Number');

export const preferSpecificAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    hasSuggestions: true,
    docs: {
      url: docsUrl(NAME),
      description: 'Require the dedicated matcher where one exists',
    },
    messages: {
      specific: message(
        NAME,
        'Generic assertion',
        'A failure here reports only the boolean, not the values',
        'Use {{assertion}}',
      ),
      replace: 'Replace with {{assertion}}',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const text = (node: TSESTree.Node): string =>
      context.sourceCode.getText(node);
    const report = (
      node: TSESTree.CallExpression,
      to: string,
      fix = true,
    ): void =>
      context.report({
        node: node.callee,
        messageId: 'specific',
        data: { assertion: to },
        suggest: fix
          ? [
              {
                messageId: 'replace',
                data: { assertion: to },
                fix: (fixer) => fixer.replaceText(node, to),
              },
            ]
          : null,
      });

    /** Writes one assertion in the style of the one being replaced. */
    function writer(node: TSESTree.CallExpression, found: Assertion) {
      const callee = node.callee as TSESTree.MemberExpression;
      if (found.style === 'jest')
        return (
          subject: TSESTree.Node,
          positive: boolean,
          m: Matcher,
          argument?: TSESTree.Node,
        ): string =>
          `expect(${text(subject)})${positive ? '' : '.not'}.${m.jest}(${argument ? text(argument) : ''})`;
      if (found.style === 'chai-assert') {
        // chai's `assert` is only recognised as `assert.method(...)`.
        const object = text(callee.object);
        const rest = node.arguments
          .slice(2)
          .map((a) => `, ${text(a)}`)
          .join('');
        return (
          subject: TSESTree.Node,
          positive: boolean,
          m: Matcher,
          argument?: TSESTree.Node,
        ): string =>
          `${object}.${positive ? m.assert : m.notAssert}(${text(subject)}${argument ? `, ${text(argument)}` : ''}${rest})`;
      }
      // chai BDD: keep `expect(x, message)` or `x.should`.
      // Walked by hand: the subject of `.should` need not be a name.
      let head: TSESTree.Node = callee.object;
      let should = false;
      while (head.type === AST_NODE_TYPES.MemberExpression) {
        if (propertyName(head) === 'should') should = true;
        head = head.object;
      }
      const message =
        !should && head.type === AST_NODE_TYPES.CallExpression
          ? head.arguments
              .slice(1)
              .map((a) => `, ${text(a)}`)
              .join('')
          : '';
      return (
        subject: TSESTree.Node,
        positive: boolean,
        m: Matcher,
        argument?: TSESTree.Node,
      ): string => {
        const chai = argument ? `${m.chai}(${text(argument)})` : m.chai;
        const not = positive ? '' : '.not';
        if (!should)
          return `expect(${text(subject)}${message}).to${not}.${chai}`;
        const receiver = SAFE_RECEIVERS.has(subject.type)
          ? text(subject)
          : `(${text(subject)})`;
        return `${receiver}.should${not}.${chai}`;
      };
    }

    function playwright(node: TSESTree.CallExpression): boolean {
      const expectation = expectationOf(context.sourceCode, node);
      const actual = expectation?.actual;
      if (
        !expectation ||
        actual?.type !== AST_NODE_TYPES.AwaitExpression ||
        !['toBe', 'toEqual', 'toStrictEqual'].includes(expectation.matcher) ||
        node.arguments.length !== 1 ||
        bindingOf(
          context.sourceCode,
          chainOf(node.callee)?.root as TSESTree.Identifier,
        ).module !== '@playwright/test'
      )
        return false;
      const getter = actual.argument;
      if (
        getter.type !== AST_NODE_TYPES.CallExpression ||
        getter.arguments.length > 0 ||
        getter.callee.type !== AST_NODE_TYPES.MemberExpression ||
        !isLocator(getter.callee.object)
      )
        return false;
      const method = propertyName(getter.callee)!;
      const locator = text(getter.callee.object);
      const [expected] = node.arguments;
      const states = STATES[method];
      if (
        states &&
        expected.type === AST_NODE_TYPES.Literal &&
        typeof expected.value === 'boolean'
      ) {
        const state = states[expected.value === expectation.negated ? 1 : 0];
        report(node, `await expect(${locator}).${state}()`, false);
        return true;
      }
      const value = VALUES[method];
      if (!value) return false;
      const not = expectation.negated ? '.not' : '';
      report(
        node,
        `await expect(${locator})${not}.${value}(${text(expected)})`,
        false,
      );
      return true;
    }

    function isLocator(node: TSESTree.Node): boolean {
      const current = resolveValue(context.sourceCode, node);
      if (
        current.type !== AST_NODE_TYPES.CallExpression ||
        current.callee.type !== AST_NODE_TYPES.MemberExpression ||
        !FACTORIES.has(propertyName(current.callee)!)
      )
        return false;
      const root = current.callee.object;
      return (
        (root.type === AST_NODE_TYPES.Identifier && root.name === 'page') ||
        isLocator(root)
      );
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (playwright(node)) return;
        const found = callAssertionOf(context.sourceCode, node);
        if (!found?.expected || !found.comparison || found.style === 'node')
          return;
        const { actual, expected, negated, style } = found;
        if (style === 'chai-assert' && found.comparison !== 'strict') return;
        const nullish = nullishOf(expected);
        if (style === 'cypress') {
          const chainer = String((found.matcher as TSESTree.Literal).value);
          if (!nullish || !/^(not\.)?(deep\.)?equal$/.test(chainer)) return;
          if (!chainOf(actual)?.names.includes('wrap')) return;
          const method = propertyName(node.callee as TSESTree.MemberExpression);
          report(
            node,
            `${text(actual)}.${method}('${negated ? 'not.' : ''}be.${nullish}')`,
          );
          return;
        }
        const write = writer(node, found);
        const positive = !negated;
        const isNullish = (
          kind: 'null' | 'undefined',
          subject: TSESTree.Node,
          same: boolean,
        ): string => {
          // jest has `toBeDefined`, not `.not.toBeUndefined`.
          if (kind === 'undefined' && !same && style !== 'chai-bdd')
            return write(subject, true, MATCHERS.defined);
          return write(subject, same, MATCHERS[kind]);
        };
        if (nullish) {
          report(node, isNullish(nullish, actual, positive));
          return;
        }
        if (style === 'jest' && isNaNValue(expected)) {
          report(node, write(actual, positive, MATCHERS.nan));
          return;
        }
        if (isLength(actual)) {
          if (style !== 'chai-assert' || positive)
            report(
              node,
              write(actual.object, positive, MATCHERS.length, expected),
            );
          return;
        }
        if (
          expected.type !== AST_NODE_TYPES.Literal ||
          typeof expected.value !== 'boolean'
        )
          return;
        const same = expected.value !== negated;
        if (actual.type === AST_NODE_TYPES.BinaryExpression) {
          const { operator, left, right } = actual;
          const lhs = left as TSESTree.Node;
          if (operator === '===' || operator === '!==') {
            const equal = operator === '===' ? same : !same;
            const leftNullish = nullishOf(lhs);
            const kind = leftNullish ?? nullishOf(right);
            if (kind) {
              report(node, isNullish(kind, leftNullish ? right : lhs, equal));
              return;
            }
            const sized = isLength(lhs)
              ? ([lhs, right] as const)
              : isLength(right)
                ? ([right, lhs] as const)
                : null;
            if (sized) {
              if (style !== 'chai-assert' || equal)
                report(
                  node,
                  write(
                    (sized[0] as TSESTree.MemberExpression).object,
                    equal,
                    MATCHERS.length,
                    sized[1],
                  ),
                );
              return;
            }
            report(node, write(lhs, equal, MATCHERS.equal, right));
          } else if (operator === 'instanceof') {
            report(node, write(lhs, same, MATCHERS.instance, right));
          } else if (isNumeric(lhs) && isNumeric(right)) {
            const effective = same ? operator : INVERSE[operator];
            const m = effective && ORDER[effective];
            if (m) report(node, write(lhs, true, m, right));
          }
          return;
        }
        if (
          actual.type === AST_NODE_TYPES.CallExpression &&
          actual.callee.type === AST_NODE_TYPES.MemberExpression &&
          propertyName(actual.callee) === 'includes' &&
          actual.arguments.length === 1 &&
          isString(actual.callee.object)
        )
          report(
            node,
            write(
              actual.callee.object,
              same,
              MATCHERS.include,
              actual.arguments[0] as TSESTree.Node,
            ),
          );
      },
    };
  },
});
