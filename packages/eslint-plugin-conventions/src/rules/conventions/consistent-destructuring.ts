import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';

type MessageIds = 'useBinding';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-destructuring.md';

type Destructured = {
  node: TSESTree.VariableDeclarator;
  object: string;
  key: string;
  name: string;
};

const isWritten = (node: TSESTree.Node): boolean => {
  const parent = node.parent!;
  switch (parent.type) {
    case 'AssignmentExpression':
    case 'AssignmentPattern':
    case 'ForOfStatement':
    case 'ForInStatement':
      return parent.left === node;
    case 'UpdateExpression':
    case 'ArrayPattern':
    case 'RestElement':
      return true;
    case 'UnaryExpression':
      return parent.operator === 'delete';
    case 'Property':
      return parent.parent.type === 'ObjectPattern' && parent.value === node;
    default:
      return false;
  }
};

// Calling the bare binding would lose the object as `this`.
const isCalled = (node: TSESTree.Node): boolean => {
  const parent = node.parent!;
  return (
    ((parent.type === 'CallExpression' || parent.type === 'NewExpression') &&
      parent.callee === node) ||
    (parent.type === 'TaggedTemplateExpression' && parent.tag === node)
  );
};

export const consistentDestructuring = createRule<RuleOptions, MessageIds>({
  name: 'consistent-destructuring',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'A destructured property is read through its binding',
    },
    messages: {
      useBinding: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Property read again after destructuring',
        description: 'Property read again after destructuring',
        severity: 'LOW',
        fix: 'Use the destructured variable {{name}}',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let declared: Destructured[] = [];
    let reads: TSESTree.MemberExpression[] = [];
    let effects: TSESTree.Node[] = [];
    const written = new Set<string>();

    const lookup = (node: TSESTree.Node, name: string) => {
      let scope: TSESLint.Scope.Scope | null =
        context.sourceCode.getScope(node);
      while (scope && !scope.set.has(name)) scope = scope.upper;
      return scope?.set.get(name);
    };

    // The read is later in the same block and function, with nothing in
    // between that could have changed the object.
    const stillCurrent = (
      { node, object }: Destructured,
      read: TSESTree.MemberExpression,
    ) => {
      const [, end] = node.range;
      if (read.range[0] < end) return false;
      let current: TSESTree.Node | undefined = read;
      while (current && current !== node.parent.parent) {
        if (/Function|PropertyDefinition|StaticBlock/.test(current.type))
          return false;
        current = current.parent;
      }
      if (!current) return false;
      if (effects.some((e) => e.range[0] >= end && e.range[1] <= read.range[0]))
        return false;
      if (object === 'this') return true;
      const variable = lookup(read, object);
      return (
        variable === lookup(node, object) &&
        !variable?.references.some((ref) => ref.isWrite() && !ref.init)
      );
    };

    const effect = (node: TSESTree.Node) => {
      effects.push(node);
    };

    return {
      Program() {
        declared = [];
        reads = [];
        effects = [];
        written.clear();
      },
      CallExpression: effect,
      NewExpression: effect,
      AwaitExpression: effect,
      YieldExpression: effect,
      TaggedTemplateExpression: effect,
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        const { id, init, parent } = node;
        if (parent.kind !== 'const' || id.type !== 'ObjectPattern') return;
        if (init?.type !== 'Identifier' && init?.type !== 'ThisExpression')
          return;
        for (const property of id.properties) {
          if (property.type !== 'Property') continue;
          const key = keyName(property.computed, property.key);
          if (key === null || property.value.type !== 'Identifier') continue;
          declared.push({
            node,
            object: context.sourceCode.getText(init),
            key,
            name: property.value.name,
          });
        }
      },
      MemberExpression(node: TSESTree.MemberExpression) {
        const key = keyName(node.computed, node.property);
        if (key === null) return;
        if (isWritten(node))
          written.add(`${context.sourceCode.getText(node.object)}.${key}`);
        else if (!isCalled(node)) reads.push(node);
      },
      'Program:exit'() {
        for (const read of reads) {
          const object = context.sourceCode.getText(read.object);
          const key = keyName(read.computed, read.property);
          if (written.has(`${object}.${key}`)) continue;
          const match = declared.find(
            (entry) =>
              entry.object === object &&
              entry.key === key &&
              stillCurrent(entry, read) &&
              lookup(read, entry.name)?.defs[0]?.node === entry.node,
          );
          if (match)
            context.report({
              node: read,
              messageId: 'useBinding',
              data: { name: match.name },
            });
        }
      },
    };
  },
});
