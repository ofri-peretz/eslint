/** Reports a test that starts with `if (x) return;`: it is reported as passed when nothing ran. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  objectKeyName,
} from '@interlace/eslint-devkit';
import {
  type FunctionNode,
  type SourceCode,
  type TestCall,
  bindingOf,
  docsUrl,
  importsAny,
  message,
  testCallOf,
} from '../utils/test-ast';

type MessageIds = 'earlyReturn' | 'suggestSkip';
const NAME = 'no-early-return-test-skip';

type Runner = 'playwright' | 'nodeTest' | 'bun' | 'vitest' | 'mocha';
const RUNNERS: Array<[string, Runner]> = [
  ['@playwright/test', 'playwright'],
  ['node:test', 'nodeTest'],
  ['bun:test', 'bun'],
  ['vitest', 'vitest'],
  ['mocha', 'mocha'],
];

/**
 * The runner of this file, taken from its imports. Jest, Jasmine and AVA have no
 * runtime skip, so a file that imports none of the above is left alone.
 */
const runnerOf = (sourceCode: SourceCode): Runner | undefined =>
  RUNNERS.find(([module]) =>
    importsAny(sourceCode.ast, new Set([module])),
  )?.[1];

function soleBareReturn(
  statement: TSESTree.Statement,
): TSESTree.ReturnStatement | null {
  if (statement.type === AST_NODE_TYPES.ReturnStatement)
    return statement.argument ? null : statement;
  return statement.type === AST_NODE_TYPES.BlockStatement &&
    statement.body.length === 1
    ? soleBareReturn(statement.body[0])
    : null;
}

/** The fix that says out loud what the guard meant, when the runner offers one. */
function suggestion(
  sourceCode: SourceCode,
  runner: Runner,
  call: TestCall,
  callback: FunctionNode,
  guard: TSESTree.IfStatement,
): TSESLint.ReportFixFunction | null {
  const [first] = callback.params;
  const param = first?.type === AST_NODE_TYPES.Identifier ? first.name : null;
  const replaceReturn =
    (text: string): TSESLint.ReportFixFunction =>
    (fixer) =>
      fixer.replaceText(guard.consequent, text);
  const condition = sourceCode.getText(guard.test);
  if (runner === 'playwright')
    return (fixer) =>
      fixer.replaceText(guard, `${call.root.name}.skip(${condition});`);
  if (runner === 'mocha')
    return callback.type === AST_NODE_TYPES.FunctionExpression
      ? replaceReturn('{ this.skip(); }')
      : null;
  if (runner === 'nodeTest')
    return param ? replaceReturn(`{ ${param}.skip(); return; }`) : null;
  if (runner === 'vitest') {
    if (param) return replaceReturn(`{ ${param}.skip(); }`);
    if (first?.type !== AST_NODE_TYPES.ObjectPattern) return null;
    for (const p of first.properties)
      if (
        p.type === AST_NODE_TYPES.Property &&
        objectKeyName(p) === 'skip' &&
        p.value.type === AST_NODE_TYPES.Identifier
      )
        return replaceReturn(`{ ${p.value.name}(); }`);
    return null;
  }
  const callee = (guard.parent.parent!.parent as TSESTree.CallExpression)
    .callee;
  if (callee.type !== AST_NODE_TYPES.Identifier || callback.params.length > 0)
    return null;
  // From the previous token, so the guard's own line goes with it.
  const before = sourceCode.getTokenBefore(guard) as TSESTree.Token;
  return (fixer) => [
    fixer.replaceText(callee, `${callee.name}.skipIf(${condition})`),
    fixer.removeRange([before.range[1], guard.range[1]]),
  ];
}

export const noEarlyReturnTestSkip = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow skipping a test with an early return',
    },
    messages: {
      earlyReturn: message(
        NAME,
        'Silent test skip',
        'Returning early reports this test as passed although it checked nothing',
        'Skip it through the runner so the report shows it as skipped',
      ),
      suggestSkip: 'Skip through the test runner',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      'CallExpression:exit'(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        const call = testCallOf(sourceCode, node);
        const callback = node.arguments.at(-1) as FunctionNode | undefined;
        if (
          call?.kind !== 'test' ||
          callback !== call.callback ||
          callback?.body.type !== AST_NODE_TYPES.BlockStatement ||
          (node.callee.type === AST_NODE_TYPES.MemberExpression &&
            propertyName(node.callee) === 'skip')
        )
          return;
        const [guard, ...rest] = callback.body.body;
        if (
          guard?.type !== AST_NODE_TYPES.IfStatement ||
          guard.alternate ||
          rest.length === 0
        )
          return;
        const returned = soleBareReturn(guard.consequent);
        const runner = returned && runnerOf(sourceCode);
        if (!returned || !runner) return;
        // Parameterized and imported-elsewhere tests are not this runner's.
        if (call.modifiers.includes('each') || call.modifiers.includes('for'))
          return;
        const { module } = bindingOf(sourceCode, call.root);
        if (module === '@jest/globals') return;
        const fix = suggestion(sourceCode, runner, call, callback, guard);
        context.report({
          node: returned,
          messageId: 'earlyReturn',
          suggest: fix ? [{ messageId: 'suggestSkip', fix }] : [],
        });
      },
    };
  },
});
