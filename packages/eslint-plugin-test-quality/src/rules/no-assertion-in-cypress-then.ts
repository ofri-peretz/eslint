/** Reports a DOM query followed by `.then()` that only asserts: `.then` runs once, `.should` retries. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  unwrapTypeSyntax,
  objectKeyName,
} from '@interlace/eslint-devkit';
import { callAssertionOf, propertyAssertionOf } from '../utils/comparison';
import {
  bindingOf,
  chainOf,
  docsUrl,
  isFunction,
  message,
  some,
  staticString,
  type FunctionNode,
} from '../utils/test-ast';

type MessageIds = 'once' | 'useShould';
const NAME = 'no-assertion-in-cypress-then';
type Kind = 'string' | 'value' | 'record' | 'yielded';
const STRING_METHODS = new Set(['trim', 'toLowerCase', 'toUpperCase']);
const QUERIES = new Set(
  'children closest contains eq filter find first focused get last next nextAll nextUntil not parent parents parentsUntil prev prevAll prevUntil root shadow siblings'.split(
    ' ',
  ),
);
const propertyKey = (p: TSESTree.Property): string | null => objectKeyName(p);

export const noAssertionInCypressThen = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow non-retrying assertions after Cypress DOM queries',
    },
    messages: {
      once: message(
        NAME,
        'Assertion that never retries',
        '.then() runs once, so this fails if the page is not ready yet',
        'Use .should(), which retries until it passes or times out',
      ),
      useShould: 'Replace .then() with .should()',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    type Kinds = Map<string, Kind>;

    function kindOf(expression: TSESTree.Node, bound: Kinds): Kind | null {
      const node = unwrapTypeSyntax(expression);
      const all = (list: (TSESTree.Node | null)[]): boolean =>
        list.every((e) => !!e && kindOf(e, bound) !== null);
      switch (node.type) {
        case AST_NODE_TYPES.Literal:
          return typeof node.value === 'string' ? 'string' : 'value';
        case AST_NODE_TYPES.Identifier:
          return bound.get(node.name) ?? null;
        case AST_NODE_TYPES.TemplateLiteral:
          return all(node.expressions) ? 'string' : null;
        case AST_NODE_TYPES.UnaryExpression:
          return node.operator !== 'delete' && all([node.argument])
            ? 'value'
            : null;
        case AST_NODE_TYPES.BinaryExpression:
        case AST_NODE_TYPES.LogicalExpression:
          return all([node.left as TSESTree.Node, node.right]) ? 'value' : null;
        case AST_NODE_TYPES.ConditionalExpression:
          return all([node.test, node.consequent, node.alternate])
            ? 'value'
            : null;
        case AST_NODE_TYPES.ArrayExpression:
          return node.elements.every((e) => e === null || all([e]))
            ? 'record'
            : null;
        case AST_NODE_TYPES.ObjectExpression:
          return node.properties.every(
            (p) =>
              p.type === AST_NODE_TYPES.Property &&
              p.kind === 'init' &&
              !p.method &&
              propertyKey(p) !== null &&
              propertyKey(p) !== '__proto__' &&
              all([p.value as TSESTree.Node]),
          )
            ? 'record'
            : null;
        case AST_NODE_TYPES.MemberExpression:
          return propertyName(node) !== null &&
            kindOf(node.object, bound) === 'record'
            ? 'value'
            : null;
        case AST_NODE_TYPES.CallExpression: {
          if (
            node.arguments.length > 0 ||
            node.callee.type !== AST_NODE_TYPES.MemberExpression
          )
            return null;
          const method = propertyName(node.callee)!;
          const receiver = kindOf(node.callee.object, bound);
          if (method === 'text' && receiver === 'yielded') return 'string';
          return receiver === 'string' && STRING_METHODS.has(method)
            ? 'string'
            : null;
        }
        default:
          return null;
      }
    }

    function isQueryChain(node: TSESTree.Node): boolean {
      let current = unwrapTypeSyntax(node);
      let queries = 0;
      while (
        current.type === AST_NODE_TYPES.CallExpression &&
        !current.optional &&
        current.callee.type === AST_NODE_TYPES.MemberExpression
      ) {
        const method = propertyName(current.callee)!;
        const safe = current.arguments.every((argument, index) => {
          if (method === 'get' && index === 0) {
            // An `@alias` is not a selector and does not re-query.
            const text =
              argument.type === AST_NODE_TYPES.TemplateLiteral
                ? argument.quasis[0].value.cooked
                : staticString(argument);
            return !!text && !text.startsWith('@');
          }
          return (
            argument.type !== AST_NODE_TYPES.SpreadElement &&
            kindOf(argument, new Map()) !== null
          );
        });
        if (!QUERIES.has(method) || !safe) return false;
        queries++;
        current = unwrapTypeSyntax(current.callee.object);
      }
      return (
        queries > 0 &&
        current.type === AST_NODE_TYPES.Identifier &&
        current.name === 'cy' &&
        !bindingOf(context.sourceCode, current).local
      );
    }

    function onlyAsserts(callback: FunctionNode): boolean {
      const [param] = callback.params;
      if (
        callback.async ||
        callback.generator ||
        callback.params.length !== 1 ||
        param.type !== AST_NODE_TYPES.Identifier ||
        callback.body.type !== AST_NODE_TYPES.BlockStatement
      )
        return false;
      const bound: Kinds = new Map([[param.name, 'yielded']]);
      const derived = new Set([param.name]);
      const usesSubject = (node: TSESTree.Node | null): boolean =>
        !!node &&
        some(
          context.sourceCode,
          node,
          (child) =>
            child.type === AST_NODE_TYPES.Identifier && derived.has(child.name),
        );
      let checked = false;
      for (const statement of callback.body.body) {
        if (statement.type === AST_NODE_TYPES.VariableDeclaration) {
          if (statement.kind !== 'const') return false;
          for (const { id, init } of statement.declarations) {
            const kind = init && kindOf(init, bound);
            if (id.type !== AST_NODE_TYPES.Identifier || !init || !kind)
              return false;
            bound.set(id.name, kind);
            if (usesSubject(init)) derived.add(id.name);
          }
          continue;
        }
        if (statement.type !== AST_NODE_TYPES.ExpressionStatement) return false;
        const { expression } = statement;
        const assertion =
          expression.type === AST_NODE_TYPES.CallExpression
            ? callAssertionOf(context.sourceCode, expression)
            : expression.type === AST_NODE_TYPES.MemberExpression
              ? propertyAssertionOf(context.sourceCode, expression)
              : null;
        const root = chainOf(expression)?.root;
        if (
          !assertion ||
          !root ||
          (root.name !== 'expect' && root.name !== 'assert') ||
          bindingOf(context.sourceCode, root).local
        )
          return false;
        // Every argument on the way down must be free of side effects.
        for (
          let current: TSESTree.Node = expression;
          current.type === AST_NODE_TYPES.CallExpression ||
          current.type === AST_NODE_TYPES.MemberExpression;
          current =
            current.type === AST_NODE_TYPES.CallExpression
              ? current.callee
              : current.object
        )
          if (
            current.type === AST_NODE_TYPES.CallExpression &&
            !current.arguments.every(
              (a) =>
                a.type !== AST_NODE_TYPES.SpreadElement &&
                kindOf(a, bound) !== null,
            )
          )
            return false;
        checked ||=
          usesSubject(assertion.actual) || usesSubject(assertion.expected);
      }
      return checked;
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        const [callback] = node.arguments;
        if (
          node.optional ||
          node.typeArguments ||
          node.arguments.length !== 1 ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'then' ||
          !isFunction(callback) ||
          !isQueryChain(callee.object) ||
          !onlyAsserts(callback)
        )
          return;
        context.report({
          node: callee.property,
          messageId: 'once',
          suggest: [
            {
              messageId: 'useShould',
              fix: (fixer) =>
                fixer.replaceText(
                  callee.property,
                  callee.computed ? "'should'" : 'should',
                ),
            },
          ],
        });
      },
    };
  },
});
