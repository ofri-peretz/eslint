/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/** ESLint Rule: no-incomplete-accessor-override. Overriding a getter alone drops the inherited setter, and the reverse. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  staticString,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import { followDeclaredConst } from '../../lib/static-values';

type MessageIds = 'incompleteOverride';
type RuleOptions = [];
type ClassNode = TSESTree.ClassDeclaration | TSESTree.ClassExpression;
type Shape = 'absent' | 'unknown' | 'data' | 'get' | 'set' | 'both';
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-incomplete-accessor-override.md';

export const noIncompleteAccessorOverride = createRule<RuleOptions, MessageIds>(
  {
    name: 'no-incomplete-accessor-override',
    meta: {
      interop: { runtimes: ['eslint'] },
      type: 'problem',
      docs: {
        url: DOC,
        description:
          'Disallow overriding only one half of an inherited getter and setter',
      },
      messages: {
        incompleteOverride: formatLLMMessage({
          icon: MessageIcons.WARNING,
          issueName: 'Half of an accessor overridden',
          description:
            'This {{own}}ter replaces the whole `{{name}}` property, so the inherited {{lost}}ter is gone',
          severity: 'HIGH',
          fix: 'Define both the getter and the setter in this class; delegate the other one to `super`',
          documentationLink: DOC,
        }),
      },
      schema: [],
    },
    defaultOptions: [],
    createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
      /** The property a member defines: a string, `null` for private or symbol keys, `undefined` when unknowable. */
      const nameOf = (
        member: Exclude<
          TSESTree.ClassElement,
          TSESTree.StaticBlock | TSESTree.TSIndexSignature
        >,
      ): string | null | undefined => {
        const { key } = member;
        if (!member.computed) {
          if (key.type === AST_NODE_TYPES.PrivateIdentifier) return null;
          return key.type === AST_NODE_TYPES.Identifier
            ? key.name
            : String((key as TSESTree.Literal).value);
        }
        const value = followDeclaredConst(key, context.sourceCode);
        if (value.type === AST_NODE_TYPES.Literal) return String(value.value);
        const isSymbol =
          (value.type === AST_NODE_TYPES.MemberExpression &&
            value.object.type === AST_NODE_TYPES.Identifier &&
            value.object.name === 'Symbol') ||
          (value.type === AST_NODE_TYPES.CallExpression &&
            value.callee.type === AST_NODE_TYPES.Identifier &&
            value.callee.name === 'Symbol');
        return isSymbol ? null : (staticString(value) ?? undefined);
      };

      /** What `name` is on this class alone. */
      const shapeOf = (
        node: ClassNode,
        name: string,
        isStatic: boolean,
      ): Shape => {
        let shape: Shape = 'absent';
        let isField = false;
        for (const member of node.body.body) {
          if (
            member.type === AST_NODE_TYPES.StaticBlock ||
            member.type === AST_NODE_TYPES.TSIndexSignature
          )
            continue;
          if (member.static !== isStatic) continue;
          const memberName = nameOf(member);
          if (memberName === undefined) return 'unknown';
          if (memberName !== name) continue;
          if (member.decorators?.length) return 'unknown';
          // `declare` members are types only: they define nothing at run time.
          if (member.type === AST_NODE_TYPES.AccessorProperty && member.declare)
            continue;
          if (member.type === AST_NODE_TYPES.PropertyDefinition) {
            isField ||= !member.declare;
          } else if (member.type === AST_NODE_TYPES.AccessorProperty) {
            shape = 'both';
          } else if (
            member.type === AST_NODE_TYPES.MethodDefinition &&
            member.value.body
          ) {
            if (member.kind === 'get' || member.kind === 'set') {
              const kind = member.kind;
              shape =
                shape === 'absent' || shape === 'data' || shape === kind
                  ? kind
                  : 'both';
            } else {
              shape = 'data';
            }
          }
        }
        return isField ? 'data' : shape;
      };

      /** The class an `extends` clause names, when the file says which one that is. */
      const resolveClass = (
        node: TSESTree.Node,
        seen: Set<TSESTree.Node>,
      ): ClassNode | null => {
        let current: TSESTree.Node = node;
        // a loop, not recursion: an alias chain can be thousands of declarations long
        for (;;) {
          const expression = unwrapTypeSyntax(current);
          if (seen.has(expression)) return null;
          seen.add(expression);
          if (
            expression.type === AST_NODE_TYPES.ClassExpression ||
            expression.type === AST_NODE_TYPES.ClassDeclaration
          )
            return expression.declare || expression.decorators?.length
              ? null
              : expression;
          if (expression.type !== AST_NODE_TYPES.Identifier) return null;
          const variable = variableOf(expression, context.sourceCode);
          if (variable?.defs.length !== 1) return null;
          const [definition] = variable.defs;
          if (definition?.type === 'ClassName') {
            if (variable.references.some((r) => r.isWrite())) return null;
            current = definition.node;
            continue;
          }
          if (
            definition?.type !== 'Variable' ||
            definition.parent.kind !== 'const'
          )
            return null;
          const { id, init } = definition.node;
          if (id.type !== AST_NODE_TYPES.Identifier || !init) return null;
          current = init;
        }
      };

      const check = (node: ClassNode) => {
        if (!node.superClass || node.declare || node.decorators?.length) return;
        const reported = new Set<string>();
        for (const member of node.body.body) {
          if (
            member.type !== AST_NODE_TYPES.MethodDefinition ||
            !member.value.body
          )
            continue;
          if (member.kind !== 'get' && member.kind !== 'set') continue;
          const name = nameOf(member);
          if (name === null || name === undefined) continue;
          if (member.static && (name === 'name' || name === 'length')) continue;
          // Every class defines its own `prototype.constructor`, so nothing inherited is left to lose.
          if (!member.static && name === 'constructor') continue;
          const id = `${String(member.static)}:${name}`;
          const own = shapeOf(node, name, member.static);
          if (reported.has(id) || (own !== 'get' && own !== 'set')) continue;

          const seen = new Set<TSESTree.Node>([node]);
          let parent = resolveClass(node.superClass, seen);
          while (parent) {
            const inherited = shapeOf(parent, name, member.static);
            if (inherited === 'absent') {
              parent = parent.superClass
                ? resolveClass(parent.superClass, seen)
                : null;
              continue;
            }
            const lost = own === 'get' ? 'set' : 'get';
            if (inherited === 'both' || inherited === lost) {
              reported.add(id);
              context.report({
                node: member.key,
                messageId: 'incompleteOverride',
                data: { own, lost, name },
              });
            }
            break;
          }
        }
      };

      return { ClassDeclaration: check, ClassExpression: check };
    },
  },
);
