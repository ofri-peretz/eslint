/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-future-reserved-word
 * A variable, parameter, function, class or type named with a word the
 * language reserves (`package`, `interface`, `let`, `static`, `yield`,
 * `await`, ...) is a syntax error in strict mode, in modules and in older
 * engines. The rule reports each declaration whose binding is one of those
 * words. Property names, method names and member accesses are not bindings
 * and are not reported.
 */
import type { TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'reservedWord';
type RuleOptions = [];

/**
 * The ECMAScript future reserved words (strict mode, modules) and keywords.
 *
 * @vocabulary ECMAScript `ReservedWord` — https://tc39.es/ecma262/#sec-keywords-and-reserved-words
 */
const RESERVED = new Set([
  'implements',
  'interface',
  'package',
  'private',
  'protected',
  'public',
  'enum',
  'class',
  'const',
  'export',
  'extends',
  'import',
  'super',
  'let',
  'static',
  'yield',
  'await',
]);

export const noFutureReservedWord = createRule<RuleOptions, MessageIds>({
  name: 'no-future-reserved-word',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-future-reserved-word.md',
      description:
        'Disallow naming a variable, parameter, function or class with a future reserved word',
    },
    messages: {
      reservedWord: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Reserved word as identifier',
        description:
          '"{{name}}" is reserved by the language and is a syntax error in strict mode and modules',
        severity: 'MEDIUM',
        fix: 'Rename "{{name}}" to a word the language does not reserve',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-future-reserved-word.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      'Program:exit'() {
        const { scopeManager } = context.sourceCode;
        for (const scope of scopeManager!.scopes) {
          for (const variable of scope.variables) {
            if (!RESERVED.has(variable.name)) continue;
            const def = variable.defs[0];
            // An enum member is a property name, not a binding.
            if (!def || def.node.type === 'TSEnumMember') continue;
            context.report({
              node: def.name,
              messageId: 'reservedWord',
              data: { name: variable.name },
            });
          }
        }
      },
    };
  },
});
