/** Reports three or more tests in one block that differ only in literal values. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import {
  docsUrl,
  importsAny,
  message,
  staticString,
  testCallOf,
} from '../utils/test-ast';

type MessageIds = 'parameterize';
const NAME = 'prefer-parameterized-tests';
const IGNORED = new Set(['parent', 'loc', 'range', 'start', 'end']);
const CONCRETE = new Set([
  'only',
  'concurrent',
  'failing',
  'fails',
  'sequential',
  'fail',
  'slow',
]);
/** Runners with no `test.each`. */
const UNSUPPORTED = new Set([
  'cypress',
  'jasmine',
  'mocha',
  'node:test',
  'ava',
  'tap',
  'uvu',
]);

export const preferParameterizedTests = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: docsUrl(NAME),
      description:
        'Require copy-pasted tests that differ only in values to be parameterized',
    },
    messages: {
      parameterize: message(
        NAME,
        'Copy-pasted tests',
        '{{count}} tests here differ only in literal values',
        'Write one test.each / for loop over a table of cases',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** A regex has no kind: two different patterns are two different tests. */
    const category = (node: TSESTree.Literal): string | null => {
      if ('regex' in node && node.regex) return null;
      return node.value === null ? 'null' : typeof node.value;
    };

    /** Same shape; literals of one kind may differ and are collected. */
    function alike(
      a: unknown,
      b: unknown,
      differing: Set<TSESTree.Literal>,
    ): boolean {
      if (Array.isArray(a))
        return (
          Array.isArray(b) &&
          a.length === b.length &&
          a.every((x, i) => alike(x, b[i], differing))
        );
      if (!a || !b || typeof a !== 'object' || typeof b !== 'object')
        return Object.is(a, b);
      const left = a as Record<string, unknown>;
      const right = b as Record<string, unknown>;
      if (left['type'] !== right['type']) return false;
      if (left['type'] === AST_NODE_TYPES.Literal) {
        const x = a as TSESTree.Literal;
        const y = b as TSESTree.Literal;
        const kind = category(x);
        if (kind === null || kind !== category(y)) return x.raw === y.raw;
        if (!Object.is(x.value, y.value)) differing.add(x);
        return true;
      }
      return Object.keys(left)
        .filter((key) => !IGNORED.has(key))
        .every((key) => alike(left[key], right[key], differing));
    }

    interface Candidate {
      title: TSESTree.Node;
      body: TSESTree.Statement[];
    }

    function check(statements: readonly TSESTree.Node[]): void {
      const { sourceCode } = context;
      const tests: Candidate[] = [];
      for (const statement of statements) {
        if (
          statement.type !== AST_NODE_TYPES.ExpressionStatement ||
          statement.expression.type !== AST_NODE_TYPES.CallExpression
        )
          continue;
        const call = testCallOf(sourceCode, statement.expression);
        if (
          !call?.callback ||
          (call.name !== 'it' && call.name !== 'test') ||
          !call.modifiers.every((m) => CONCRETE.has(m)) ||
          !call.title ||
          staticString(call.title) === null ||
          call.callback.body.type !== AST_NODE_TYPES.BlockStatement ||
          call.callback.body.body.length < 2
        )
          continue;
        tests.push({ title: call.title, body: call.callback.body.body });
      }
      const handled = new Set<Candidate>();
      tests.forEach((test, index) => {
        if (handled.has(test)) return;
        const parameters = new Set<TSESTree.Literal>();
        const similar = tests.slice(index + 1).filter((other) => {
          if (handled.has(other)) return false;
          const differing = new Set<TSESTree.Literal>();
          if (!alike(test.body, other.body, differing)) return false;
          const all = new Set([...parameters, ...differing]);
          if (all.size > 3 || test.body.length <= all.size) return false;
          differing.forEach((node) => parameters.add(node));
          return true;
        });
        if (similar.length < 2 || parameters.size === 0) return;
        for (const other of [test, ...similar]) handled.add(other);
        context.report({
          node: test.title,
          messageId: 'parameterize',
          data: { count: similar.length + 1 },
        });
      });
    }

    const unsupported = (): boolean =>
      importsAny(context.sourceCode.ast, UNSUPPORTED);

    return {
      'Program:exit'(node: TSESTree.Program) {
        if (!unsupported()) check(node.body);
      },
      BlockStatement(node: TSESTree.BlockStatement) {
        if (!unsupported()) check(node.body);
      },
    };
  },
});
