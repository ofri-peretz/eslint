/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint } from '@interlace/eslint-devkit';
import { withCanonicalDocsUrls } from '@interlace/eslint-devkit';

// Conventions rules
import { noCommentedCode } from './rules/conventions/no-commented-code';
import { expiringTodoComments } from './rules/conventions/expiring-todo-comments';
import { preferCodePoint } from './rules/conventions/prefer-code-point';
import { preferDomNodeTextContent } from './rules/conventions/prefer-dom-node-text-content';
import { noConsoleSpaces } from './rules/conventions/no-console-spaces';
import { noDeprecatedApi } from './rules/deprecation/no-deprecated-api';
import { preferDependencyVersionStrategy } from './rules/conventions/prefer-dependency-version-strategy';
import { filenameCase } from './rules/conventions/filename-case';
import { consistentExistenceIndexCheck } from './rules/conventions/consistent-existence-index-check';
import { noJsonSchemaTags } from './rules/conventions/no-json-schema-tags';
import { requireDataTestId } from './rules/conventions/require-data-testid';
import { utmTaxonomy } from './rules/conventions/utm-taxonomy';
import { noRawCrossPropertyHref } from './rules/conventions/no-raw-cross-property-href';
import { analyticsEventNaming } from './rules/conventions/analytics-event-naming';
import { noMagicNumbers } from './rules/conventions/no-magic-numbers';
import { noBlanketEslintDisable } from './rules/conventions/no-blanket-eslint-disable';
import { noEmptyFile } from './rules/conventions/no-empty-file';
import { noUselessReExport } from './rules/conventions/no-useless-re-export';
import { requireModuleSpecifiers } from './rules/conventions/require-module-specifiers';
import { requireModuleAttributes } from './rules/conventions/require-module-attributes';
import { preferExportFrom } from './rules/conventions/prefer-export-from';
import { noTodoTag } from './rules/conventions/no-todo-tag';
import { noFixmeTag } from './rules/conventions/no-fixme-tag';
import { customErrorDefinition } from './rules/conventions/custom-error-definition';
import { consistentDateClone } from './rules/conventions/consistent-date-clone';
import { consistentEmptyArraySpread } from './rules/conventions/consistent-empty-array-spread';
import { consistentJsonFileRead } from './rules/conventions/consistent-json-file-read';
import { consistentOptionalChaining } from './rules/conventions/consistent-optional-chaining';
import { className } from './rules/conventions/class-name';
import { functionName } from './rules/conventions/function-name';
import { variableName } from './rules/conventions/variable-name';
import { idMatch } from './rules/conventions/id-match';
import { noNonFunctionVerbPrefix } from './rules/conventions/no-non-function-verb-prefix';
import { arrowFunctionConvention } from './rules/conventions/arrow-function-convention';
import { boolParamDefault } from './rules/conventions/bool-param-default';
import { callArgumentLine } from './rules/conventions/call-argument-line';
import { commentRegex } from './rules/conventions/comment-regex';
import { declarationsInGlobalScope } from './rules/conventions/declarations-in-global-scope';
import { elseifWithoutElse } from './rules/conventions/elseif-without-else';
import { fileHeader } from './rules/conventions/file-header';
import { fileNameDifferFromClass } from './rules/conventions/file-name-differ-from-class';
import { maxUnionSize } from './rules/conventions/max-union-size';
import { noNestedIncdec } from './rules/conventions/no-nested-incdec';
import { noSonarComments } from './rules/conventions/no-sonar-comments';
import { noUndefinedAssignment } from './rules/conventions/no-undefined-assignment';
import { preferObjectLiteral } from './rules/conventions/prefer-object-literal';
import { publicStaticReadonly } from './rules/conventions/public-static-readonly';
import { shorthandPropertyGrouping } from './rules/conventions/shorthand-property-grouping';
import { tooManyBreakOrContinueInLoop } from './rules/conventions/too-many-break-or-continue-in-loop';
import { useTypeAlias } from './rules/conventions/use-type-alias';
import { noEmptyLinkText } from './rules/conventions/no-empty-link-text';
import { catchErrorName } from './rules/conventions/catch-error-name';
import { classReferenceInStaticMethods } from './rules/conventions/class-reference-in-static-methods';
import { commaSpacing } from './rules/conventions/comma-spacing';
import { commentContent } from './rules/conventions/comment-content';
import { consistentArrowReturnStyle } from './rules/conventions/consistent-arrow-return-style';
import { consistentBooleanName } from './rules/conventions/consistent-boolean-name';
import { consistentClassMemberOrder } from './rules/conventions/consistent-class-member-order';
import { consistentCompoundWords } from './rules/conventions/consistent-compound-words';
import { consistentConditionalObjectSpread } from './rules/conventions/consistent-conditional-object-spread';
import { consistentDestructuring } from './rules/conventions/consistent-destructuring';
import { consistentExportDecoratorPosition } from './rules/conventions/consistent-export-decorator-position';
import { consistentFunctionStyle } from './rules/conventions/consistent-function-style';
import { consistentTemplateLiteralEscape } from './rules/conventions/consistent-template-literal-escape';
import { consistentTupleLabels } from './rules/conventions/consistent-tuple-labels';
import { defaultExportStyle } from './rules/conventions/default-export-style';
import { domNodeDataset } from './rules/conventions/dom-node-dataset';
import { emptyBraceSpaces } from './rules/conventions/empty-brace-spaces';
import { escapeCase } from './rules/conventions/escape-case';
import { explicitLengthCheck } from './rules/conventions/explicit-length-check';
import { explicitTimerDelay } from './rules/conventions/explicit-timer-delay';
import { iterationFallbackStyle } from './rules/conventions/iteration-fallback-style';
import { nameReplacements } from './rules/conventions/name-replacements';
import { noArrayReduce } from './rules/conventions/no-array-reduce';
import { noAsteriskPrefixInDocumentationComments } from './rules/conventions/no-asterisk-prefix-in-documentation-comments';
import { noAwaitExpressionMember } from './rules/conventions/no-await-expression-member';
import { noForEach } from './rules/conventions/no-for-each';
import { noKeywordPrefix } from './rules/conventions/no-keyword-prefix';
import { noManuallyWrappedComments } from './rules/conventions/no-manually-wrapped-comments';
import { noNull } from './rules/conventions/no-null';
import { noStaticOnlyClass } from './rules/conventions/no-static-only-class';
import { noThisAssignment } from './rules/conventions/no-this-assignment';
import { noTypeofUndefined } from './rules/conventions/no-typeof-undefined';
import { noUnreadableArrayDestructuring } from './rules/conventions/no-unreadable-array-destructuring';
import { noUnreadableForOfExpression } from './rules/conventions/no-unreadable-for-of-expression';
import { enforcedRuleInProse } from './rules/guidance/enforced-rule-in-prose';
import { guidanceBudget } from './rules/guidance/guidance-budget';
import { noDuplicatedGuidance } from './rules/guidance/no-duplicated-guidance';
import { procedureInMemory } from './rules/guidance/procedure-in-memory';
import { subagentDeclaresModel } from './rules/guidance/subagent-declares-model';

export const rules = {
  'no-commented-code': noCommentedCode,
  'expiring-todo-comments': expiringTodoComments,
  'prefer-code-point': preferCodePoint,
  'prefer-dom-node-text-content': preferDomNodeTextContent,
  'no-console-spaces': noConsoleSpaces,
  'no-deprecated-api': noDeprecatedApi,
  'prefer-dependency-version-strategy': preferDependencyVersionStrategy,
  'filename-case': filenameCase,
  'consistent-existence-index-check': consistentExistenceIndexCheck,
  'no-json-schema-tags': noJsonSchemaTags,
  'require-data-testid': requireDataTestId,
  'utm-taxonomy': utmTaxonomy,
  'no-raw-cross-property-href': noRawCrossPropertyHref,
  'analytics-event-naming': analyticsEventNaming,
  'no-magic-numbers': noMagicNumbers,
  'no-blanket-eslint-disable': noBlanketEslintDisable,
  'no-empty-file': noEmptyFile,
  'no-useless-re-export': noUselessReExport,
  'require-module-specifiers': requireModuleSpecifiers,
  'require-module-attributes': requireModuleAttributes,
  'prefer-export-from': preferExportFrom,
  'no-todo-tag': noTodoTag,
  'no-fixme-tag': noFixmeTag,
  'custom-error-definition': customErrorDefinition,
  'consistent-date-clone': consistentDateClone,
  'consistent-empty-array-spread': consistentEmptyArraySpread,
  'consistent-json-file-read': consistentJsonFileRead,
  'consistent-optional-chaining': consistentOptionalChaining,
  'class-name': className,
  'function-name': functionName,
  'variable-name': variableName,
  'id-match': idMatch,
  'no-non-function-verb-prefix': noNonFunctionVerbPrefix,
  'arrow-function-convention': arrowFunctionConvention,
  'bool-param-default': boolParamDefault,
  'call-argument-line': callArgumentLine,
  'comment-regex': commentRegex,
  'declarations-in-global-scope': declarationsInGlobalScope,
  'elseif-without-else': elseifWithoutElse,
  'file-header': fileHeader,
  'file-name-differ-from-class': fileNameDifferFromClass,
  'max-union-size': maxUnionSize,
  'no-nested-incdec': noNestedIncdec,
  'no-sonar-comments': noSonarComments,
  'no-undefined-assignment': noUndefinedAssignment,
  'prefer-object-literal': preferObjectLiteral,
  'public-static-readonly': publicStaticReadonly,
  'shorthand-property-grouping': shorthandPropertyGrouping,
  'too-many-break-or-continue-in-loop': tooManyBreakOrContinueInLoop,
  'use-type-alias': useTypeAlias,
  'catch-error-name': catchErrorName,
  'class-reference-in-static-methods': classReferenceInStaticMethods,
  'comma-spacing': commaSpacing,
  'comment-content': commentContent,
  'consistent-arrow-return-style': consistentArrowReturnStyle,
  'consistent-boolean-name': consistentBooleanName,
  'consistent-class-member-order': consistentClassMemberOrder,
  'consistent-compound-words': consistentCompoundWords,
  'consistent-conditional-object-spread': consistentConditionalObjectSpread,
  'consistent-destructuring': consistentDestructuring,
  'consistent-export-decorator-position': consistentExportDecoratorPosition,
  'consistent-function-style': consistentFunctionStyle,
  'consistent-template-literal-escape': consistentTemplateLiteralEscape,
  'consistent-tuple-labels': consistentTupleLabels,
  'default-export-style': defaultExportStyle,
  'dom-node-dataset': domNodeDataset,
  'empty-brace-spaces': emptyBraceSpaces,
  'escape-case': escapeCase,
  'explicit-length-check': explicitLengthCheck,
  'explicit-timer-delay': explicitTimerDelay,
  'iteration-fallback-style': iterationFallbackStyle,
  'name-replacements': nameReplacements,
  'no-array-reduce': noArrayReduce,
  'no-asterisk-prefix-in-documentation-comments':
    noAsteriskPrefixInDocumentationComments,
  'no-await-expression-member': noAwaitExpressionMember,
  'no-for-each': noForEach,
  'no-keyword-prefix': noKeywordPrefix,
  'no-manually-wrapped-comments': noManuallyWrappedComments,
  'no-null': noNull,
  'no-static-only-class': noStaticOnlyClass,
  'no-this-assignment': noThisAssignment,
  'no-typeof-undefined': noTypeofUndefined,
  'no-unreadable-array-destructuring': noUnreadableArrayDestructuring,
  'no-unreadable-for-of-expression': noUnreadableForOfExpression,
  'no-empty-link-text': noEmptyLinkText,
  // Guidance placement — Markdown rules over agent guidance files (@eslint/markdown).
  'guidance-budget': guidanceBudget,
  'enforced-rule-in-prose': enforcedRuleInProse,
  'procedure-in-memory': procedureInMemory,
  'subagent-declares-model': subagentDeclaresModel,
  'no-duplicated-guidance': noDuplicatedGuidance,
} satisfies Record<string, TSESLint.RuleModule<string, readonly unknown[]>>;

/**
 * Stamp canonical documentation URLs onto every rule above.
 *
 * Applied as a statement rather than by wrapping the object literal: the docs
 * stats generator locates the rule map with `export const rules ... = {`, and a
 * wrapping call makes that regex miss and silently report zero rules. The helper
 * mutates in place and returns the same object, so this is equivalent.
 */
withCanonicalDocsUrls('plugin-conventions', rules);

export const plugin = {
  meta: {
    name: 'eslint-plugin-conventions',
    version: '7.10.0',
  },
  rules,
} satisfies TSESLint.FlatConfig.Plugin;

/** The agent guidance files the `guidance` preset lints. */
export const GUIDANCE_FILES = [
  '**/CLAUDE.md',
  '**/CLAUDE.local.md',
  '**/AGENTS.md',
  '**/GEMINI.md',
  '**/.claude/skills/**/SKILL.md',
  '**/.claude/agents/*.md',
  '**/.claude/commands/**/*.md',
  // A plugin's subagents and commands; a file here counts only beside .claude-plugin/plugin.json.
  '**/agents/*.md',
  '**/commands/*.md',
] as const;

export const configs = {
  recommended: {
    plugins: {
      conventions: plugin,
    },
    rules: {
      'conventions/no-commented-code': 'warn',
      'conventions/expiring-todo-comments': 'warn',
      'conventions/no-deprecated-api': 'warn',
      'conventions/utm-taxonomy': 'error',
      'conventions/no-raw-cross-property-href': 'error',
      'conventions/analytics-event-naming': 'error',
      'conventions/no-blanket-eslint-disable': 'warn',
      'conventions/no-empty-file': 'warn',
      'conventions/no-useless-re-export': 'warn',
      'conventions/require-module-specifiers': 'warn',
      'conventions/require-module-attributes': 'warn',
      'conventions/custom-error-definition': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,

  /**
   * Guidance placement: the five Markdown rules over agent guidance files.
   * Needs `@eslint/markdown` registered as the `markdown` plugin in the same
   * flat config (`{ plugins: { markdown } }`), which supplies the
   * `markdown/gfm` language. Ships at `warn`; each repo moves it to `error`
   * by decision once it runs clean on `main`.
   */
  guidance: {
    files: [...GUIDANCE_FILES],
    language: 'markdown/gfm',
    plugins: {
      conventions: plugin,
    },
    rules: {
      'conventions/guidance-budget': 'warn',
      'conventions/enforced-rule-in-prose': 'warn',
      'conventions/procedure-in-memory': 'warn',
      'conventions/subagent-declares-model': 'warn',
      'conventions/no-duplicated-guidance': 'warn',
    },
  } as TSESLint.FlatConfig.Config,
} satisfies Record<string, TSESLint.FlatConfig.Config>;

export default plugin;
