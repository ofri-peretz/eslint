/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-improper-sanitization
 * Detects improper sanitization of user input (CWE-94, CWE-79, CWE-116)
 *
 * Improper sanitization occurs when user input is not properly cleaned
 * before use in sensitive contexts. This can lead to injection attacks,
 * XSS, or other security vulnerabilities.
 *
 * False Positive Reduction:
 * This rule uses security utilities to reduce false positives by detecting:
 * - Known safe sanitization patterns
 * - Trusted sanitization libraries
 * - JSDoc annotations (@sanitized, @safe)
 * - Context-aware validation
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  namesOneOf,
  propertyName,
} from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';

/*
 * `input['replace'](...)` sanitizes exactly as `input.replace(...)` does, and
 * just as improperly. Each gate below asked `property.type === 'Identifier'`,
 * so a string subscript slipped past — 34 of this rule's own true-positive
 * cases went silent when rewritten that way. `propertyName` reads the dotted
 * and subscript forms alike and still returns null for a dynamic `input[m]`.
 */
import {
  createSafetyChecker,
  type SecurityRuleOptions,
} from '@interlace/eslint-devkit';

type MessageIds =
  | 'angularSanitizerBypass'
  | 'insufficientXssProtection'
  | 'incompleteHtmlEscaping'
  | 'unsafeReplaceSanitization';

/**
 * `trustedLibraries` (default `['DOMPurify', 'he', 'validator',
 * 'express-validator']`) used to be declared here and in `meta.schema`, and
 * was never read by `create()`. It read as this rule's escape hatch — the one
 * knob a consumer would reach for to stop it reporting their sanitizer — and
 * it did nothing at all. `safeSanitizers`, immediately below, is the option
 * that actually works.
 */
export interface Options extends SecurityRuleOptions {
  /** Safe sanitization functions */
  safeSanitizers?: string[];

  /** Characters that should be escaped */
  dangerousChars?: string[];

  /** Contexts that require different encoding */
  contexts?: string[];
}

type RuleOptions = [Options?];

export const noImproperSanitization = createRule<RuleOptions, MessageIds>({
  name: 'no-improper-sanitization',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-secure-coding/docs/rules/no-improper-sanitization.md',
      description: 'Detects improper sanitization of user input',
      cwe: 'CWE-116',
    },
    messages: {
      angularSanitizerBypass: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Angular Sanitizer Bypass',
        cwe: 'CWE-79',
        description:
          '{{method}}() tells Angular not to sanitize a value that is not a constant',
        severity: 'MEDIUM',
        fix: 'Sanitize first (DOMPurify.sanitize, or sanitizer.sanitize(SecurityContext.HTML, value)), or drop the bypass and bind the value with interpolation or [innerText]',
        documentationLink: 'https://angular.dev/best-practices/security',
      }),
      insufficientXssProtection: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Insufficient XSS Protection',
        cwe: 'CWE-79',
        description: 'XSS protection is incomplete or missing',
        severity: 'HIGH',
        fix: 'Use comprehensive XSS prevention or trusted sanitization library',
        documentationLink: 'https://owasp.org/www-community/attacks/xss/',
      }),
      incompleteHtmlEscaping: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Incomplete HTML Escaping',
        cwe: 'CWE-116',
        description: 'HTML escaping misses dangerous characters',
        severity: 'MEDIUM',
        fix: 'Escape all HTML special characters: & < > " \'',
        documentationLink:
          'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html',
      }),
      // Named for the check it was written against, but it is reported from
      // exactly one place: a string reaching a response or `innerHTML`
      // carrying unescaped markup. It never fires on a `replace()` call —
      // `incompleteHtmlEscaping` is that check — so the old wording told
      // people to fix a call their code does not make. The id is kept so
      // existing suppressions keep working.
      unsafeReplaceSanitization: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unescaped Markup In Output',
        cwe: 'CWE-116',
        description: 'A string reaching this sink carries unescaped markup',
        severity: 'MEDIUM',
        fix: 'Escape the value before it reaches the sink, or send it as text rather than markup',
        documentationLink: 'https://cwe.mitre.org/data/definitions/116.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          safeSanitizers: {
            type: 'array',
            items: { type: 'string' },
            default: [
              'DOMPurify.sanitize',
              'he.encode',
              'encodeURIComponent',
              'encodeURI',
              'escape',
            ],
            description: 'Sanitizer calls treated as sufficient',
          },
          // HTML-escaping characters only. This list used to also carry the SHELL
          // metacharacters ` $ { } | ; ( ) — in a rule whose messages are
          // `incompleteHtmlEscaping` and `unsafeReplaceSanitization`. A pipe needs no
          // escaping in HTML, so `chalk.green(name + ' | ')` was reported as unescaped
          // markup, as was any literal containing a semicolon, parenthesis or brace.
          // Shell metacharacters are the business of the command-injection rules, which
          // have their own lists.
          dangerousChars: {
            type: 'array',
            items: { type: 'string' },
            default: ['<', '>', '"', "'", '&'],
            description: 'Characters a sanitizer is expected to handle',
          },
          contexts: {
            type: 'array',
            items: { type: 'string' },
            default: ['html', 'url', 'sql', 'command', 'javascript', 'css'],
            description:
              'Output contexts checked for a context-appropriate sanitizer',
          },
          trustedSanitizers: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description: 'Additional function names to consider as sanitizers',
          },
          trustedAnnotations: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Additional JSDoc annotations to consider as safe markers',
          },
          strictMode: {
            type: 'boolean',
            default: false,
            description: 'Disable all false positive detection (strict mode)',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      safeSanitizers: [
        'DOMPurify.sanitize',
        'he.encode',
        'encodeURIComponent',
        'encodeURI',
        'escape',
      ],
      dangerousChars: ['<', '>', '"', "'", '&'],
      contexts: ['html', 'url', 'sql', 'command', 'javascript', 'css'],
      trustedSanitizers: [],
      trustedAnnotations: [],
      strictMode: false,
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let safeSanitizers: string[];
    let dangerousChars: string[];
    let trustedSanitizers: string[];
    let trustedAnnotations: string[];
    let strictMode: boolean;
    let sourceCode: Readonly<TSESLint.SourceCode>;
    let filename: string;
    let safetyChecker: {
      isSafe(
        node: TSESTree.Node,
        context: TSESLint.RuleContext<string, unknown[]>,
      ): boolean;
      isSanitized(
        node: TSESTree.Node,
        context: TSESLint.RuleContext<string, unknown[]>,
      ): boolean;
      hasAnnotation(
        node: TSESTree.Node,
        context: TSESLint.RuleContext<string, unknown[]>,
      ): boolean;
    };
    /** `&amp;` `&lt;` `&#039;` `&#x27;` — a replacement that produces markup-safe text. */
    const ENTITY = /&(?:amp|lt|gt|quot|apos|#x[0-9a-f]+|#\d+);/i;
    /** The entity a quote becomes. */
    const QUOTE_ENTITY = /^(?:&quot;|&apos;|&#0?3[49];|&#x2[27];)$/i;

    /**
     * Does this expression read a value an outside party controls?
     *
     * - a member chain rooted at the request object (`req`, `request`) — exact
     *   identifier names, the Express convention, not a substring probe;
     * - a DOM input's `.value`, read off a lookup call (`getElementById`,
     *   `querySelector(All)`, `getElementsByName|ClassName|TagName`);
     * - the URL parts an attacker can set: `location.hash|search|href`.
     *
     * Walks the AST, so text inside a string literal never counts.
     */
    const readsUserInput = (root: TSESTree.Node): boolean => {
      const isUserSource = (node: TSESTree.Node): boolean => {
        if (node.type !== AST_NODE_TYPES.MemberExpression) return false;
        const prop = propertyName(node);
        const object = node.object;
        // `location.hash`, `window.location.hash`, `document.location.search`
        if (
          namesOneOf(prop, ['hash', 'search', 'href']) &&
          ((object.type === AST_NODE_TYPES.Identifier &&
            object.name === 'location') ||
            (object.type === AST_NODE_TYPES.MemberExpression &&
              propertyName(object) === 'location'))
        ) {
          return true;
        }
        // `document.getElementById('q').value`
        if (
          prop === 'value' &&
          object.type === AST_NODE_TYPES.CallExpression &&
          object.callee.type === AST_NODE_TYPES.MemberExpression
        ) {
          return namesOneOf(propertyName(object.callee), [
            'getElementById',
            'getElementsByName',
            'getElementsByClassName',
            'getElementsByTagName',
            'querySelector',
            'querySelectorAll',
          ]);
        }
        // `req.body.x`, `request.query.q`: the chain's root is the request.
        let base: TSESTree.Node = node;
        while (base.type === AST_NODE_TYPES.MemberExpression) {
          base = base.object;
        }
        return (
          base.type === AST_NODE_TYPES.Identifier &&
          (base.name === 'req' || base.name === 'request')
        );
      };
      const visit = (node: TSESTree.Node): boolean => {
        if (isUserSource(node)) return true;
        for (const [key, child] of Object.entries(node)) {
          if (key === 'parent') continue;
          for (const item of Array.isArray(child) ? child : [child]) {
            if (
              item !== null &&
              typeof item === 'object' &&
              typeof (item as { type?: unknown }).type === 'string' &&
              visit(item as TSESTree.Node)
            ) {
              return true;
            }
          }
        }
        return false;
      };
      return visit(root);
    };

    /**
     * Check if sanitization is safe
     */
    const isSafeSanitizer = (callText: string): boolean => {
      return safeSanitizers.some((sanitizer) => callText.includes(sanitizer));
    };

    /** `x.replace(…)` — the same predicate the CallExpression handler uses. */
    const isReplaceCall = (
      node: TSESTree.Node | undefined,
    ): node is TSESTree.CallExpression =>
      node?.type === 'CallExpression' &&
      node.callee.type === 'MemberExpression' &&
      propertyName(node.callee) === 'replace';

    /**
     * True when another `.replace()` consumes this call's result, i.e. this is
     * not the end of the chain.
     *
     * `a.replace(x).replace(y).replace(z)` is ONE escaping decision, not three.
     * The previous implementation read `sourceCode.getText(node)` at every link
     * and judged the prefix it happened to see, so a chain that is complete at
     * its end still reported once for every link that was incomplete so far.
     * Shopify CLI's `renderAuthCallbackPage` (`&`→`<`→`>`→`"`) reported twice
     * per escaper and its own `escapeHtml` (all five characters) reported twice
     * more — 8 of this rule's 14 wild-corpus findings were the rule reading its
     * own subject halfway through.
     */
    const isMidChain = (node: TSESTree.CallExpression): boolean => {
      const parent = node.parent as TSESTree.Node | undefined;
      const grandparent = parent?.parent as TSESTree.Node | undefined;
      // If the grandparent is a `.replace()` whose callee is this node's
      // parent, then that parent is the `….replace` member access and this
      // node is its receiver: another link follows.
      return isReplaceCall(grandparent) && grandparent.callee === parent;
    };

    /**
     * The literal search pattern of a `.replace()` first argument: the source
     * of a regex literal, or the text of a string literal. Anything computed
     * (a variable, a `new RegExp`, a concatenation) yields undefined — the rule
     * cannot say which character it targets, so it must not guess.
     */
    const staticPattern = (
      node: TSESTree.Node | undefined,
    ): string | undefined => {
      if (node?.type !== 'Literal') return undefined;
      const withRegex = node as TSESTree.Literal & {
        regex?: { pattern: string };
      };
      if (withRegex.regex) return withRegex.regex.pattern;
      return typeof node.value === 'string' ? node.value : undefined;
    };

    /** The literal replacement text of a `.replace()` second argument. */
    const staticReplacement = (
      node: TSESTree.Node | undefined,
    ): string | undefined => {
      if (node?.type === 'Literal') {
        return typeof node.value === 'string' ? node.value : undefined;
      }
      if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) {
        return node.quasis.map((quasi) => quasi.value.cooked!).join('');
      }
      return undefined;
    };

    /** Walk a terminal `.replace()` back down its receiver chain. */
    const replaceChain = (
      terminal: TSESTree.CallExpression,
    ): { pattern?: string; replacement?: string }[] => {
      const pairs: { pattern?: string; replacement?: string }[] = [];
      let current: TSESTree.Node | undefined = terminal;
      while (isReplaceCall(current)) {
        pairs.push({
          pattern: staticPattern(current.arguments[0]),
          replacement: staticReplacement(current.arguments[1]),
        });
        current = (current.callee as TSESTree.MemberExpression).object;
      }
      return pairs;
    };

    /**
     * `s = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
     *  if (quote) { s = s.replace(/"/g, '&quot;'); }`
     *
     * An escaper that takes the quote decision as a parameter: ampersand and
     * the angle brackets always, the double quote when the caller says the
     * output lands in an attribute. The chain on its own is incomplete only if
     * the quote step is missing, and here the very next statements of the same
     * block escape it into the same variable — so the helper does escape every
     * character the rule asks for, on a path the caller chooses. The chain has
     * to be assigned back to a plain identifier, and a LATER statement of the
     * same block (as itself, or the body of an `if`) has to rewrite that same
     * identifier with a `"` pattern and a quote entity.
     */
    const quoteEscapedLater = (call: TSESTree.CallExpression): boolean => {
      const assignment = call.parent;
      if (
        assignment?.type !== AST_NODE_TYPES.AssignmentExpression ||
        assignment.operator !== '=' ||
        assignment.right !== call ||
        assignment.left.type !== AST_NODE_TYPES.Identifier
      ) {
        return false;
      }
      /** The variable an identifier reads or writes, by scope — not by spelling. */
      const variableOf = (id: TSESTree.Identifier) =>
        sourceCode.getScope(id).references.find((ref) => ref.identifier === id)
          ?.resolved ?? null;
      const target = variableOf(assignment.left);
      const statement = assignment.parent;
      const block = statement.parent;
      if (
        statement.type !== AST_NODE_TYPES.ExpressionStatement ||
        (block?.type !== AST_NODE_TYPES.BlockStatement &&
          block?.type !== AST_NODE_TYPES.Program)
      ) {
        return false;
      }
      const escapesQuoteInto = (stmt: TSESTree.Node | null): boolean => {
        if (stmt?.type === AST_NODE_TYPES.BlockStatement) {
          return stmt.body.some((inner) => escapesQuoteInto(inner));
        }
        if (stmt?.type !== AST_NODE_TYPES.ExpressionStatement) return false;
        const write = stmt.expression;
        if (
          write.type !== AST_NODE_TYPES.AssignmentExpression ||
          write.operator !== '=' ||
          write.left.type !== AST_NODE_TYPES.Identifier ||
          variableOf(write.left) !== target ||
          !isReplaceCall(write.right)
        ) {
          return false;
        }
        const quote = write.right;
        const receiver = (quote.callee as TSESTree.MemberExpression).object;
        return (
          receiver.type === AST_NODE_TYPES.Identifier &&
          variableOf(receiver) === target &&
          staticPattern(quote.arguments[0]) === '"' &&
          /^(?:&quot;|&#0?34;|&#x22;)$/i.test(
            staticReplacement(quote.arguments[1]) ?? '',
          )
        );
      };
      /** Does anything in this statement read or write the escaped variable? */
      const touchesTarget = (stmt: TSESTree.Node): boolean =>
        target !== null &&
        target.references.some(
          (ref) =>
            ref.identifier.range[0] >= stmt.range[0] &&
            ref.identifier.range[1] <= stmt.range[1],
        );
      for (const later of block.body.slice(block.body.indexOf(statement) + 1)) {
        // An unconditional exit ends the scan: nothing after it runs.
        if (
          later.type === AST_NODE_TYPES.ReturnStatement ||
          later.type === AST_NODE_TYPES.ThrowStatement
        ) {
          return false;
        }
        if (
          later.type === AST_NODE_TYPES.IfStatement
            ? escapesQuoteInto(later.consequent)
            : escapesQuoteInto(later)
        ) {
          return true;
        }
        // Any other statement that touches the value uses it before the quote
        // step has run.
        if (touchesTarget(later)) return false;
      }
      return false;
    };

    /**
     * Does this file ship a link that escapes a QUOTE into an entity: the
     * attribute-context half of an escaping pair? Collected once per file.
     */
    let escapesQuotesSomewhere: boolean | null = null;
    const fileEscapesQuotes = (): boolean => {
      if (escapesQuotesSomewhere !== null) return escapesQuotesSomewhere;
      escapesQuotesSomewhere = false;
      const keys = sourceCode.visitorKeys;
      const stack: TSESTree.Node[] = [sourceCode.ast];
      while (stack.length > 0 && !escapesQuotesSomewhere) {
        const current = stack.pop() as TSESTree.Node;
        if (
          isReplaceCall(current) &&
          ['"', "'"].includes(staticPattern(current.arguments[0]) ?? '') &&
          QUOTE_ENTITY.test(staticReplacement(current.arguments[1]) ?? '')
        ) {
          escapesQuotesSomewhere = true;
        }
        for (const key of keys[current.type] as readonly string[]) {
          const child = (current as unknown as Record<string, unknown>)[key];
          for (const item of Array.isArray(child) ? child : [child]) {
            if (item !== null && typeof item === 'object') {
              stack.push(item as TSESTree.Node);
            }
          }
        }
      }
      return escapesQuotesSomewhere;
    };

    /** The static text a `+` chain or template contributes, dynamic parts as ''. */
    const staticText = (node: TSESTree.Node): string => {
      if (node.type === AST_NODE_TYPES.Literal) return String(node.value);
      if (node.type === AST_NODE_TYPES.TemplateLiteral) {
        return node.quasis.map((quasi) => quasi.value.raw).join('');
      }
      if (
        node.type === AST_NODE_TYPES.BinaryExpression &&
        node.operator === '+'
      ) {
        return staticText(node.left) + staticText(node.right);
      }
      return '';
    };

    /**
     * Does this call sit INSIDE a tag, between `<` and the `>` that closes it?
     * The text written before it decides: the last `<` after the last `>` means
     * an attribute value (or a tag name) is being written.
     */
    const textBefore = (call: TSESTree.CallExpression): string => {
      const parent = call.parent as TSESTree.Node;
      if (parent.type === AST_NODE_TYPES.TemplateLiteral) {
        return parent.quasis
          .slice(0, parent.expressions.indexOf(call) + 1)
          .map((quasi) => quasi.value.raw)
          .join('');
      }
      if (
        parent.type === AST_NODE_TYPES.BinaryExpression &&
        parent.operator === '+' &&
        parent.right === call
      ) {
        return staticText(parent.left);
      }
      return '';
    };

    const isInsideTag = (call: TSESTree.CallExpression): boolean => {
      const before = textBefore(call);
      return before.lastIndexOf('<') > before.lastIndexOf('>');
    };

    /**
     * `esc(x)` written inside a quoted attribute, where `esc` is a function of
     * this file that returns `s.replace(/[&<>]/g, <lookup>)`: the pattern names
     * the angle brackets but not the quote that delimits the attribute, so a
     * value can end it. Only the regex literal is read; a pattern spelled with
     * an escape sequence is left alone, since it may name the quote.
     */
    const isQuoteBlindEscaperInAttribute = (
      call: TSESTree.CallExpression,
    ): boolean => {
      if (call.callee.type !== AST_NODE_TYPES.Identifier) return false;
      const quote = /=\s*(["'])[^"']*$/.exec(textBefore(call))?.[1];
      if (quote === undefined) return false;
      let scope: ReturnType<typeof sourceCode.getScope> | null =
        sourceCode.getScope(call);
      while (scope && !scope.set.has(call.callee.name)) scope = scope.upper;
      const variable = scope?.set.get(call.callee.name);
      const def = variable?.defs[0]?.node as TSESTree.Node | undefined;
      const fn =
        def?.type === AST_NODE_TYPES.VariableDeclarator ? def.init : def;
      if (
        fn?.type !== AST_NODE_TYPES.FunctionDeclaration &&
        fn?.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
        fn?.type !== AST_NODE_TYPES.FunctionExpression
      ) {
        return false;
      }
      const body = fn.body;
      const returned =
        body.type === AST_NODE_TYPES.BlockStatement
          ? body.body.length === 1 &&
            body.body[0].type === AST_NODE_TYPES.ReturnStatement
            ? body.body[0].argument
            : null
          : body;
      if (!returned || !isReplaceCall(returned)) return false;
      const pattern = staticPattern(returned.arguments[0]);
      const replacement = returned.arguments[1];
      return (
        pattern !== undefined &&
        replacement !== undefined &&
        replacement.type !== AST_NODE_TYPES.Literal &&
        pattern.includes('<') &&
        pattern.includes('>') &&
        !pattern.includes(quote) &&
        !/\\[xu]/.test(pattern)
      );
    };

    /**
     * A `& < >` escaper that is a function of its own, in a file that also ships
     * the quote-escaping half, and that this file never calls inside a tag.
     *
     * A quote has to be escaped only where it can end an attribute value. A file
     * that splits the duty (`escapeText` beside `escapeAttribute`) has said which
     * helper owns attributes, and the evidence that it holds is in the same file:
     * no call of the text helper sits in a tag. The chain must be the function's
     * whole return value, and the function a named declaration or a `const`, so
     * its call sites can be read. A call site the file does not contain (an
     * export) is not evidence either way, and the exemption is withdrawn the
     * moment one in-file call writes into a tag.
     */
    const isTextEscaperBesideAttributeEscaper = (
      chain: TSESTree.CallExpression,
    ): boolean => {
      const holder = chain.parent as TSESTree.Node | undefined;
      if (holder === undefined) return false;
      const fn =
        holder.type === AST_NODE_TYPES.ReturnStatement
          ? (holder.parent?.parent as TSESTree.Node | undefined)
          : holder;
      if (
        fn === undefined ||
        (fn.type !== AST_NODE_TYPES.FunctionDeclaration &&
          fn.type !== AST_NODE_TYPES.FunctionExpression &&
          fn.type !== AST_NODE_TYPES.ArrowFunctionExpression)
      ) {
        return false;
      }
      const binder =
        fn.type === AST_NODE_TYPES.FunctionDeclaration
          ? fn
          : (fn.parent as TSESTree.Node);
      if (
        binder.type !== AST_NODE_TYPES.FunctionDeclaration &&
        binder.type !== AST_NODE_TYPES.VariableDeclarator
      ) {
        return false;
      }
      const [variable] = sourceCode.getDeclaredVariables(binder);
      return (
        variable !== undefined &&
        fileEscapesQuotes() &&
        !variable.references.some(
          (ref) =>
            !ref.init &&
            ref.identifier.parent?.type === AST_NODE_TYPES.CallExpression &&
            ref.identifier.parent.callee === ref.identifier &&
            isInsideTag(ref.identifier.parent),
        )
      );
    };

    /**
     * Check whether a `.replace()` chain is an INCOMPLETE HTML escaper.
     *
     * Two conditions, both about meaning rather than shape:
     *
     * 1. The chain must actually escape a tag character — a pair whose pattern
     *    IS `<` or `>` and whose replacement is an HTML entity. Stripping or
     *    rewriting markup is not escaping: `template.replace(/>\s+/g, '>')`
     *    (whitespace trimming), `otherContent.replace(/<!--[\s\S]*?-->/g, '')`
     *    (comment removal) and `html.replace(/<\/head>/, '<script …></head>')`
     *    (tag injection) all matched the old `/replace\(\s*\/[<>]/` text probe
     *    and none of them is trying to escape anything. That probe accounted
     *    for the other 6 wild-corpus findings.
     * 2. Given that it IS escaping, the chain is incomplete unless it also
     *    produces an ampersand entity and a quote entity somewhere.
     */
    const isIncompleteReplaceSanitization = (
      callExpression: TSESTree.CallExpression,
      quoteEscapedAfter = false,
    ): boolean => {
      const pairs = replaceChain(callExpression);

      const escapesTagChar = pairs.some(
        (pair) =>
          (pair.pattern === '<' || pair.pattern === '>') &&
          pair.replacement !== undefined &&
          ENTITY.test(pair.replacement),
      );
      if (!escapesTagChar) return false;

      const replacements = pairs.map((pair) => pair.replacement ?? '').join('');
      const hasQuoteEscaping = /&quot;|&#x27;|&#0?39;|&apos;/i.test(
        replacements,
      );
      const hasAmpersandEscaping = /&amp;/.test(replacements);

      // A quote step that runs later satisfies the quote requirement only; the
      // ampersand requirement is independent.
      return !((hasQuoteEscaping || quoteEscapedAfter) && hasAmpersandEscaping);
    };

    /**
     * Angular's `DomSanitizer` escape hatches. Each one marks a value as already
     * safe for one context and switches off the framework's sanitiser for it; the
     * method names exist nowhere else, so the name is the evidence.
     */
    const ANGULAR_BYPASS = new Set([
      'bypassSecurityTrustHtml',
      'bypassSecurityTrustScript',
      'bypassSecurityTrustStyle',
      'bypassSecurityTrustUrl',
      'bypassSecurityTrustResourceUrl',
    ]);

    const MAX_CONSTANT_DEPTH = 8;

    /** The `const` a name resolves to, if it resolves to exactly one. */
    const constInitializer = (
      id: TSESTree.Identifier,
    ): TSESTree.Expression | undefined => {
      let scope: ReturnType<typeof sourceCode.getScope> | null =
        sourceCode.getScope(id);
      while (scope) {
        const variable = scope.set.get(id.name);
        if (variable) {
          const [def, ...rest] = variable.defs;
          if (
            rest.length === 0 &&
            def?.type === 'Variable' &&
            def.parent.kind === 'const' &&
            def.node.id.type === AST_NODE_TYPES.Identifier
          ) {
            return def.node.init ?? undefined;
          }
          return undefined;
        }
        scope = scope.upper;
      }
      return undefined;
    };

    /** `DOMPurify.sanitize(x)`, `sanitizer.sanitize(ctx, x)`, `escapeHtml(x)`. */
    const isSanitizerCall = (node: TSESTree.CallExpression): boolean => {
      const callee = node.callee;
      const text = sourceCode.getText(callee);
      if (
        [
          ...safeSanitizers,
          ...trustedSanitizers,
          'escapeHtml',
          'escapeHTML',
          'htmlEscape',
        ].some((name) => text === name || text.endsWith(`.${name}`))
      ) {
        return true;
      }
      return (
        callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(callee) === 'sanitize'
      );
    };

    /**
     * Is every leaf of this expression text the developer typed, or the output
     * of a sanitizer? A `const` bound to such an expression counts; a `let`, a
     * parameter, a property read and an arbitrary call do not.
     */
    const isTrustedInput = (expr: TSESTree.Node, depth = 0): boolean => {
      if (depth > MAX_CONSTANT_DEPTH) return false;
      switch (expr.type) {
        case AST_NODE_TYPES.Literal:
          return !('regex' in expr && expr.regex);
        case AST_NODE_TYPES.TemplateLiteral:
          return expr.expressions.every((e) => isTrustedInput(e, depth + 1));
        case AST_NODE_TYPES.BinaryExpression:
          return (
            expr.operator === '+' &&
            isTrustedInput(expr.left, depth + 1) &&
            isTrustedInput(expr.right, depth + 1)
          );
        case AST_NODE_TYPES.LogicalExpression:
          return (
            isTrustedInput(expr.left, depth + 1) &&
            isTrustedInput(expr.right, depth + 1)
          );
        case AST_NODE_TYPES.TSAsExpression:
        case AST_NODE_TYPES.TSSatisfiesExpression:
        case AST_NODE_TYPES.TSNonNullExpression:
        case AST_NODE_TYPES.TSTypeAssertion:
          return isTrustedInput(expr.expression, depth + 1);
        case AST_NODE_TYPES.CallExpression:
          return isSanitizerCall(expr);
        case AST_NODE_TYPES.Identifier: {
          const init = constInitializer(expr);
          return init !== undefined && isTrustedInput(init, depth + 1);
        }
        default:
          return false;
      }
    };

    /**
     * Is this literal itself a value of the object or array a `.json()` call
     * serialises? The response is `application/json`, so a `<` in a string there
     * is not markup, and what a SIBLING field holds says nothing about it. A
     * literal that is one operand of a concatenation or a template is part of a
     * larger string whose other pieces may be tainted, and is not this.
     */
    const isJsonValue = (
      literal: TSESTree.Node,
      call: TSESTree.CallExpression,
    ): boolean => {
      if (propertyName(call.callee as TSESTree.MemberExpression) !== 'json') {
        return false;
      }
      let current: TSESTree.Node = literal;
      for (;;) {
        const parent = current.parent as TSESTree.Node;
        if (parent === call) {
          return call.arguments.includes(
            current as TSESTree.CallExpressionArgument,
          );
        }
        if (
          (parent.type === AST_NODE_TYPES.Property &&
            parent.value === current) ||
          parent.type === AST_NODE_TYPES.ObjectExpression ||
          parent.type === AST_NODE_TYPES.ArrayExpression ||
          parent.type === AST_NODE_TYPES.TSAsExpression ||
          parent.type === AST_NODE_TYPES.TSSatisfiesExpression
        ) {
          current = parent;
          continue;
        }
        return false;
      }
    };

    /** The variable a name resolves to, if it is declared exactly once. */
    const soleVariable = (id: TSESTree.Identifier) => {
      let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(id);
      while (scope) {
        const variable = scope.set.get(id.name);
        if (variable) {
          return variable.defs.length === 1 ? variable : undefined;
        }
        scope = scope.upper;
      }
      return undefined;
    };
    const soleDefinition = (id: TSESTree.Identifier) =>
      soleVariable(id)?.defs[0];

    /**
     * Is this a function of this file that writes `&lt;` or replaces every `<`?
     * What the function does decides, not what it is called.
     */
    const isLocalEscaper = (callee: TSESTree.Identifier): boolean => {
      const definition = soleDefinition(callee)?.node;
      const fn =
        definition?.type === AST_NODE_TYPES.VariableDeclarator
          ? definition.init
          : definition;
      if (
        fn?.type !== AST_NODE_TYPES.FunctionDeclaration &&
        fn?.type !== AST_NODE_TYPES.FunctionExpression &&
        fn?.type !== AST_NODE_TYPES.ArrowFunctionExpression
      ) {
        return false;
      }
      const writesEntity = (node: TSESTree.Node): boolean =>
        (node.type === AST_NODE_TYPES.Literal &&
          (node.value === '&lt;' ||
            // `.replace(/[&<>"']/g, (c) => ENTITIES[c])`: every `<` is replaced,
            // the entity itself sits in a table elsewhere.
            ('regex' in node &&
              node.regex.flags.includes('g') &&
              /^\[(?!\^)[^\]]*<[^\]]*\]$/.test(node.regex.pattern) &&
              node.parent.type === AST_NODE_TYPES.CallExpression &&
              node.parent.callee.type === AST_NODE_TYPES.MemberExpression &&
              propertyName(node.parent.callee) === 'replace'))) ||
        Object.entries(node).some(
          ([key, child]) =>
            key !== 'parent' &&
            (Array.isArray(child) ? child : [child]).some(
              (item) =>
                typeof (item as { type?: unknown } | null)?.type === 'string' &&
                writesEntity(item as TSESTree.Node),
            ),
        );
      return writesEntity(fn.body);
    };

    /** `escapeHtml` / `DOMPurify.sanitize` / `encodeURIComponent`… */
    const sanitizerNames = () =>
      new Set([
        ...safeSanitizers,
        ...trustedSanitizers,
        'escapeHtml',
        'escapeHTML',
        'htmlEscape',
      ]);
    const calleeName = (callee: TSESTree.Node): string | undefined => {
      if (callee.type === 'Identifier') return callee.name;
      if (
        callee.type === 'MemberExpression' &&
        callee.object.type === 'Identifier' &&
        callee.property.type === 'Identifier'
      ) {
        return `${callee.object.name}.${callee.property.name}`;
      }
      return undefined;
    };

    /** Initializers being resolved; a const cycle terminates as unsafe. */
    const resolving = new Set<TSESTree.Node>();
    /**
     * Every leaf is either text the developer typed or a value that has
     * been run through a sanitizer — nothing an attacker controls
     * reaches the sink unescaped.
     */
    const isSafeText = (expr: TSESTree.Node): boolean => {
      if (expr.type === 'Literal') {
        // A number, a boolean or `null` cannot carry markup, so it cannot
        // be the thing that needs escaping. Excluding them made one
        // primitive poison the whole payload: `res.json([{ id: 1, text:
        // "You don't have permission" }])` — an id field beside the
        // string — put the array back on the dangerous-character path and
        // reported the apostrophe again. A regex literal is deliberately
        // NOT here; `expr.value` is a RegExp object and its source can
        // contain `<`.
        if (
          expr.value === null ||
          typeof expr.value === 'number' ||
          typeof expr.value === 'boolean' ||
          typeof expr.value === 'bigint'
        ) {
          return true;
        }
        return typeof expr.value === 'string';
      }
      if (expr.type === 'TemplateLiteral') {
        return expr.expressions.every((inner) => isSafeText(inner));
      }
      // A `const` bound once to safe text IS that text. `let`, `var`,
      // parameters and imports can change or come from elsewhere, so
      // they stay unresolved.
      if (expr.type === 'Identifier') {
        const init = constInitializer(expr);
        if (init === undefined || resolving.has(init)) return false;
        resolving.add(init);
        const safe = isSafeText(init);
        resolving.delete(init);
        return safe;
      }
      // Every unary operator yields a number, a boolean, a type name or
      // `undefined`, and every binary operator but `+` a number or a
      // boolean: none of them can carry markup.
      // `'<p>Total: ' + price * qty + '</p>'` has nothing to escape.
      if (expr.type === 'UnaryExpression') return true;
      if (expr.type === 'BinaryExpression') {
        return (
          expr.operator !== '+' ||
          (isSafeText(expr.left) && isSafeText(expr.right))
        );
      }
      // A choice is safe when everything it can yield is.
      if (expr.type === 'ConditionalExpression') {
        return isSafeText(expr.consequent) && isSafeText(expr.alternate);
      }
      if (expr.type === 'LogicalExpression') {
        return isSafeText(expr.left) && isSafeText(expr.right);
      }
      // A tag receives the values apart from the text and escapes them
      // itself. `String.raw` is the one built-in tag, and it does not.
      if (expr.type === 'TaggedTemplateExpression') {
        return expr.tag.type === 'MemberExpression' &&
          propertyName(expr.tag) === 'raw'
          ? isSafeText(expr.quasi)
          : true;
      }
      if (expr.type === 'ObjectExpression') {
        return expr.properties.every(
          (property) =>
            property.type === 'Property' && isSafeText(property.value),
        );
      }
      // The climb above already walks through arrays, but the safety
      // test did not, so a literal nested in one fell straight to the
      // dangerous-character check. `Response.json([{ children: [{ text:
      // "You don't have permission…" }] }])` — the Vercel marketplace
      // example — was reported three times on the apostrophe alone.
      //
      // A hole in the element list means something non-literal is
      // being spread or elided, so it is not safe text.
      if (
        expr.type === AST_NODE_TYPES.TSSatisfiesExpression ||
        expr.type === AST_NODE_TYPES.TSAsExpression ||
        expr.type === AST_NODE_TYPES.TSNonNullExpression ||
        expr.type === AST_NODE_TYPES.TSTypeAssertion
      ) {
        return isSafeText(expr.expression);
      }
      if (expr.type === AST_NODE_TYPES.ArrayExpression) {
        // `null` here is a HOLE (`[1, , 3]`), not a null literal — the
        // parser models the two differently. A hole evaluates to
        // `undefined`, which cannot carry markup either, so it is safe
        // for the same reason the primitives above are.
        return expr.elements.every(
          (element) => element === null || isSafeText(element),
        );
      }
      // `.length` is a number in every JavaScript engine, and a number
      // cannot carry markup. `res.send('<p>Users online: ' + ids.length +
      // '</p>')` (express `examples/online/index.js:53`) was reported as
      // an unescaped interpolation; there is nothing to escape.
      //
      // Non-computed only: `obj['length']` is the same property, but
      // `obj[length]` reads a variable, and this guard must not be a way
      // to smuggle an attacker-controlled key past the check.
      if (expr.type === 'MemberExpression' && propertyName(expr) === 'length') {
        return true;
      }
      if (expr.type === 'CallExpression') {
        const callee = expr.callee;
        // ['<h1>', '<li>…'].join('\n') — express/examples/resource
        // builds eight lines of static markup this way, and every one
        // of them was reported.
        if (
          callee.type === 'MemberExpression' &&
          propertyName(callee) === 'join' &&
          callee.object.type === 'ArrayExpression'
        ) {
          // Joined text is safe exactly when the array is.
          return isSafeText(callee.object);
        }
        // `items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')`: the
        // text is what the callback returns.
        if (
          callee.type === 'MemberExpression' &&
          propertyName(callee) === 'join' &&
          callee.object.type === 'CallExpression' &&
          callee.object.callee.type === 'MemberExpression' &&
          propertyName(callee.object.callee) === 'map'
        ) {
          const [callback] = callee.object.arguments;
          return (
            callback?.type === 'ArrowFunctionExpression' &&
            callback.body.type !== 'BlockStatement' &&
            isSafeText(callback.body)
          );
        }
        // @vocabulary ECMAScript: these return a number
        if (
          callee.type === 'Identifier' &&
          namesOneOf(callee.name, ['Number', 'parseInt', 'parseFloat'])
        ) {
          return true;
        }
        if (callee.type === 'Identifier' && isLocalEscaper(callee)) {
          return true;
        }
        // `res.send('user ' + escapeHtml(req.params.uid) + "'s pets")`
        // — this rule exists to demand escaping, and was reporting the
        // code that escapes. Only *named* sanitizers count; an
        // arbitrary call still taints the concatenation.
        const name = calleeName(callee);
        return name !== undefined && sanitizerNames().has(name);
      }
      return false;
    };

    /** An opening or closing tag the author typed. */
    const HTML_TAG = /<\/?[a-z][a-z0-9-]*(?=[\s/>]|$)/i;

    /**
     * `res.send(…)`, `res.write(…)` or `res.end(…)`. The receiver has to start at
     * a function parameter: that is how a handler gets its response, and it
     * leaves out the terminal and the files and sockets a module opened itself.
     */
    const isResponseCall = (call: TSESTree.CallExpression): boolean => {
      if (
        call.callee.type !== AST_NODE_TYPES.MemberExpression ||
        // @vocabulary Express and node:http response API
        !namesOneOf(propertyName(call.callee), ['send', 'write', 'end'])
      ) {
        return false;
      }
      let receiver: TSESTree.Node = call.callee;
      for (;;) {
        if (receiver.type === AST_NODE_TYPES.MemberExpression) {
          receiver = receiver.object;
        } else if (receiver.type === AST_NODE_TYPES.CallExpression) {
          receiver = receiver.callee;
        } else {
          break;
        }
      }
      return (
        receiver.type === AST_NODE_TYPES.Identifier &&
        soleDefinition(receiver)?.type === 'Parameter'
      );
    };

    /** The response call whose text this template is part of. */
    const responseCall = (
      template: TSESTree.TemplateLiteral,
    ): TSESTree.CallExpression | undefined => {
      let current: TSESTree.Node = template;
      let parent = current.parent as TSESTree.Node;
      while (
        (parent.type === AST_NODE_TYPES.BinaryExpression &&
          parent.operator === '+') ||
        (parent.type === AST_NODE_TYPES.ConditionalExpression &&
          parent.test !== current) ||
        parent.type === AST_NODE_TYPES.LogicalExpression ||
        parent.type === AST_NODE_TYPES.TemplateLiteral ||
        parent.type === AST_NODE_TYPES.TSAsExpression ||
        parent.type === AST_NODE_TYPES.TSNonNullExpression
      ) {
        current = parent;
        parent = current.parent as TSESTree.Node;
      }
      return parent.type === AST_NODE_TYPES.CallExpression &&
        parent.arguments[0] === current &&
        isResponseCall(parent)
        ? parent
        : undefined;
    };

    const contains = (outer: TSESTree.Node, inner: TSESTree.Node): boolean =>
      outer.range[0] <= inner.range[0] && inner.range[1] <= outer.range[1];

    /**
     * What a local variable can hold where `use` reads it. An assignment that
     * always runs before the read replaces the earlier ones; `+=` and one made
     * in a branch, a loop or a callback adds to them.
     */
    const valuesAt = (
      variable: TSESLint.Scope.Variable,
      use: TSESTree.Identifier,
    ): TSESTree.Node[] => {
      let values: TSESTree.Node[] = [];
      for (const { identifier, writeExpr } of variable.references) {
        if (
          !writeExpr ||
          identifier.range[0] >= use.range[0] ||
          // `h = h + x`: the `h` on the right is still the earlier text.
          contains(writeExpr, use)
        ) {
          continue;
        }
        const write = writeExpr.parent as TSESTree.Node;
        const block =
          write.type === AST_NODE_TYPES.VariableDeclarator ||
          (write.type === AST_NODE_TYPES.AssignmentExpression &&
            write.operator === '=')
            ? write.parent.parent
            : undefined;
        if (
          block?.type === AST_NODE_TYPES.BlockStatement &&
          contains(block, use)
        ) {
          values = [];
        }
        values.push(writeExpr);
      }
      return values;
    };

    /**
     * Does the text sent by `call` hold a tag the author typed, and a value that
     * nothing escaped? Local variables are followed to what was joined in them.
     */
    const sendsUnescapedHtml = (
      call: TSESTree.CallExpression,
      text: TSESTree.Node,
    ): boolean => {
      let tag = false;
      let unescaped = false;
      const seen = new Set<TSESTree.Node>();
      const pending = [text];
      for (let part = pending.pop(); part; part = pending.pop()) {
        if (seen.has(part) || safetyChecker.isSafe(part, context)) continue;
        seen.add(part);
        if (part.type === AST_NODE_TYPES.Literal) {
          tag ||= HTML_TAG.test(String(part.value));
        } else if (part.type === AST_NODE_TYPES.TemplateLiteral) {
          tag ||= part.quasis.some(({ value }) => HTML_TAG.test(value.raw));
          pending.push(...part.expressions);
        } else if (
          part.type === AST_NODE_TYPES.LogicalExpression ||
          (part.type === AST_NODE_TYPES.BinaryExpression &&
            part.operator === '+')
        ) {
          pending.push(part.left, part.right);
        } else if (part.type === AST_NODE_TYPES.ConditionalExpression) {
          pending.push(part.consequent, part.alternate);
        } else if (
          part.type === AST_NODE_TYPES.TSAsExpression ||
          part.type === AST_NODE_TYPES.TSNonNullExpression
        ) {
          pending.push(part.expression);
        } else {
          const variable =
            part.type === AST_NODE_TYPES.Identifier
              ? soleVariable(part)
              : undefined;
          const definition = variable?.defs[0];
          if (
            variable &&
            definition?.type === 'Variable' &&
            // Text built once when the module loads comes from no request.
            variable.scope.type !== 'module' &&
            variable.scope.type !== 'global'
          ) {
            pending.push(...valuesAt(variable, part as TSESTree.Identifier));
          } else if (
            // Where a parameter comes from is up to the caller.
            !(
              definition?.type === 'Parameter' &&
              contains(definition.node, call)
            )
          ) {
            unescaped ||= !isSafeText(part);
          }
        }
      }
      return tag && unescaped;
    };

    /** Calls already reported, so one call gives one finding. */
    const reportedTemplates = new WeakSet<TSESTree.Node>();
    const reportedLiterals = new WeakSet<TSESTree.Node>();

    return {
      before() {
        const options = context.options[0] || {};
        ({
          safeSanitizers = [
            'DOMPurify.sanitize',
            'he.encode',
            'encodeURIComponent',
            'encodeURI',
            'escape',
          ],
          dangerousChars = ['<', '>', '"', "'", '&'],
          trustedSanitizers = [],
          trustedAnnotations = [],
          strictMode = false,
        } = options);

        sourceCode = context.sourceCode;
        filename = context.filename;
        escapesQuotesSomewhere = null;

        // Create safety checker for false positive detection
        safetyChecker = createSafetyChecker({
          trustedSanitizers,
          trustedAnnotations,
          trustedOrmPatterns: [],
          strictMode,
        });
      },
      // Check call expressions for sanitization issues
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;

        // `sanitizer.bypassSecurityTrustHtml(value)`: Angular's sanitiser, off
        // for a value that is not a constant.
        if (callee.type === 'MemberExpression') {
          const method = propertyName(callee);
          if (method !== null && ANGULAR_BYPASS.has(method)) {
            const [argument] = node.arguments;
            if (
              argument === undefined ||
              argument.type === AST_NODE_TYPES.SpreadElement ||
              !isTrustedInput(argument)
            ) {
              context.report({
                node,
                messageId: 'angularSanitizerBypass',
                data: { method },
              });
            }
            return;
          }
        }

        if (isQuoteBlindEscaperInAttribute(node)) {
          context.report({
            node,
            messageId: 'incompleteHtmlEscaping',
            data: {
              filePath: filename,
              line: String(node.loc.start.line),
            },
          });
          return;
        }

        // Check for replace() sanitization
        if (
          callee.type === 'MemberExpression' &&
          propertyName(callee) === 'replace'
        ) {
          // One decision per chain — see isMidChain.
          if (isMidChain(node)) {
            return;
          }

          if (isIncompleteReplaceSanitization(node, quoteEscapedLater(node))) {
            if (isTextEscaperBesideAttributeEscaper(node)) {
              return;
            }
            if (safetyChecker.isSafe(node, context)) {
              return;
            }

            context.report({
              node,
              messageId: 'incompleteHtmlEscaping',
              data: {
                filePath: filename,
                line: String(node.loc?.start.line ?? 0),
              },
            });
          }
        }

        // A "custom sanitizer" check used to live here. It reported any call
        // to a function whose *name* contained sanitize/escape/clean when an
        // argument's printed text contained req./body/query/params/input/data:
        //
        //   logger.info('login attempt: ' + sanitizeForLog(req.body.username));
        //
        // That is the ILB-CWE-Corpus fixture for CWE-117, and it is the
        // *correct* code — `sanitizeForLog` strips \r\n\t before logging. The
        // check fired on writing a sanitizer and using it on user input, which
        // is the behaviour the rule is supposed to encourage, and it could not
        // be resolved by any edit short of renaming the function.
        //
        // It also asserted an impact it never established. "Custom sanitizer
        // may be incomplete or bypassable" is a claim about an implementation
        // the rule never looked at — the callee is usually imported, and the
        // check inspected only the call site. Name-and-substring matching on
        // printed source made it worse: `data` matches `metadata`, `userData`,
        // `dataset`, and the argument text was scanned inside comments and
        // string literals too.
        //
        // 8 of this rule's 42 findings on the wild corpus came from here, and
        // every one was a call to a working sanitizer. Removed rather than
        // narrowed: there is no version of "your sanitizer might be bad" that
        // is actionable without reading the sanitizer.
      },

      // Check assignments that might need sanitization
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        const left = node.left;
        const right = node.right;

        // Check for assignments to potentially dangerous properties
        if (left.type === AST_NODE_TYPES.MemberExpression) {
          // Named `sink`, not `propertyName`: a local of that name shadows the
          // devkit import and the call below would silently resolve to itself.
          // `element['innerHTML'] = x` assigns the same sink `element.innerHTML`
          // assigns.
          const sink = (propertyName(left) ?? '').toLowerCase();

          // Only the markup sinks parse what they are given. The former
          // `needsContextEncoding` text probe answered 'html' for every one of
          // these assignments (the assignment's own text names the sink), and
          // only innerHTML was then checked, so `outerHTML` went unreported.
          // `innerText`/`textContent` take text, never markup.
          if (sink === 'innerhtml' || sink === 'outerhtml') {
            // Check if right side is properly sanitized
            const rightText = sourceCode.getText(right);

            if (!isSafeSanitizer(rightText)) {
              // Provenance, not spelling. The rule used to report any text
              // containing `body`, `query`, `input` or `req.`, so
              // `el.innerHTML = bodyTemplate` (a constant) was reported on
              // PrivateBin (15 of 154). Now a value must be read from a
              // request object or a DOM input to count as user input.
              if (readsUserInput(right)) {
                if (safetyChecker.isSafe(node, context)) {
                  return;
                }

                context.report({
                  node: right,
                  messageId: 'insufficientXssProtection',
                  data: {
                    filePath: filename,
                    line: String(node.loc?.start.line ?? 0),
                  },
                });
              }
            }
          }
        }
      },

      /** `const h = '<p>' + name; res.send(h)`, and `res.end('<p>' + name)`. */
      'CallExpression:exit'(node: TSESTree.CallExpression) {
        const [text] = node.arguments;
        if (
          text === undefined ||
          reportedTemplates.has(node) ||
          reportedLiterals.has(node) ||
          !isResponseCall(node) ||
          !sendsUnescapedHtml(node, text)
        ) {
          return;
        }
        context.report({
          node: text,
          messageId: 'unsafeReplaceSanitization',
          data: { filePath: filename, line: String(text.loc.start.line) },
        });
      },

      /** `` res.send(`<h1>${name}</h1>`) ``: HTML built around an unescaped value. */
      TemplateLiteral(node: TSESTree.TemplateLiteral) {
        if (!node.quasis.some((quasi) => HTML_TAG.test(quasi.value.raw))) {
          return;
        }
        const call = responseCall(node);
        if (
          call === undefined ||
          reportedTemplates.has(call) ||
          reportedLiterals.has(call) ||
          isSafeText(node) ||
          safetyChecker.isSafe(node, context)
        ) {
          return;
        }
        reportedTemplates.add(call);
        context.report({
          node,
          messageId: 'unsafeReplaceSanitization',
          data: { filePath: filename, line: String(node.loc.start.line) },
        });
      },

      // Check string literals that might contain dangerous characters
      Literal(node: TSESTree.Literal) {
        if (typeof node.value !== 'string') {
          return;
        }

        // SAFE: literal assigned directly to innerHTML/outerHTML with no
        // concatenation or interpolation AND containing no dangerous
        // markup. Static developer-authored HTML normally has no taint
        // source (`el.innerHTML = '<span class="x"></span>'` is the
        // standard way to set static markup; flagging it would force
        // every static UI template into the noise floor) — BUT a literal
        // like `<script>alert(1)</script>` is unsafe even when
        // developer-authored, because the markup itself is the vector.
        // Only take the safe path when the literal is free of script
        // tags, inline event handlers, and `javascript:` URIs.
        // A literal is always the RIGHT side of an assignment it sits in
        // directly: the left side is a pattern or a member, never a literal.
        const directParent = node.parent as TSESTree.Node;
        if (
          directParent.type === 'AssignmentExpression' &&
          (directParent as TSESTree.AssignmentExpression).left.type ===
            'MemberExpression'
        ) {
          const left = (directParent as TSESTree.AssignmentExpression)
            .left as TSESTree.MemberExpression;
          if (
            // @vocabulary WHATWG DOM
            ['innerHTML', 'outerHTML'].includes(propertyName(left) ?? '')
          ) {
            const literalValue = node.value;
            const hasDangerousMarkup =
              /<script[\s>]|<\/script>|\son\w+\s*=|javascript:/i.test(
                literalValue,
              );
            if (!hasDangerousMarkup) {
              return;
            }
          }
        }

        const text = node.value;

        // Check if this string is used in a dangerous context
        let current: TSESTree.Node | undefined = node;
        let isInDangerousContext = false;
        let sinkCall: TSESTree.CallExpression | undefined;
        let crossedConstructor = false;

        // Every path that sets `isInDangerousContext = true` is followed by `break`,
        // so the negation in the condition is dead (CodeQL: `js/useless-conditional`).
        while (current) {
          if (current.type === 'AssignmentExpression') {
            const left = current.left;
            if (
              left.type === 'MemberExpression' &&
              // @vocabulary WHATWG DOM
              ['innerHTML', 'outerHTML'].includes(propertyName(left) ?? '')
            ) {
              isInDangerousContext = true;
              break;
            }
          } else if (current.type === 'CallExpression') {
            const callee = current.callee;
            // `ws.send(JSON.stringify({ v: hidden ? '<redacted>' : v }))`: a
            // literal that reaches the output call only as a value the
            // serialiser quotes is JSON data the author wrote, not markup being
            // composed — the same reasoning the object-argument arm below
            // applies to `res.send({ … })`. The ternary stops that arm's climb
            // (#441), so it is decided here, where the serialiser is seen.
            // Executable markup is still the vector whoever wrote it, so it
            // keeps reporting, as in the innerHTML literal path above.
            if (
              callee.type === 'MemberExpression' &&
              callee.object.type === 'Identifier' &&
              callee.object.name === 'JSON' &&
              propertyName(callee) === 'stringify' &&
              !/<script[\s>]|<\/script>|\son\w+\s*=|javascript:/i.test(text)
            ) {
              return;
            }
            if (
              callee.type === 'MemberExpression' &&
              // @vocabulary Express response API
              namesOneOf(propertyName(callee), ['write', 'send', 'json'])
            ) {
              // Could be response output
              isInDangerousContext = true;
              sinkCall = current;
              break;
            }
          } else if (current.type === AST_NODE_TYPES.NewExpression) {
            // `client.send(new Command({ … }))`: what is inside the constructor
            // configures the object being built, it is not the text written.
            crossedConstructor = true;
          }
          current = current.parent as TSESTree.Node;
        }

        if (sinkCall !== undefined && reportedTemplates.has(sinkCall)) {
          return;
        }

        if (isInDangerousContext) {
          const carriesDangerousMarkup =
            /<script[\s>]|<\/script>|\son\w+\s*=|javascript:/i.test(text);
          // Ordinary constants that are not text written to the sink. Dangerous
          // markup still reports: there the literal IS the vector.
          if (
            !carriesDangerousMarkup &&
            (crossedConstructor ||
              (sinkCall !== undefined && isJsonValue(node, sinkCall)))
          ) {
            return;
          }

          // A bare literal is developer-authored and carries no taint: nothing
          // an attacker controls reaches it, so `<` in it is markup the author
          // typed, not injection. Same reasoning the innerHTML branch above
          // already applies — extended here because the response-output path
          // (`res.send`/`write`/`json`) was reporting static HTML.
          //
          // Express's own examples/auth/index.js:89 is the case that surfaced
          // it (#398): `res.send('… <a href="/logout">logout</a>')` reported
          // CWE-116 with a message about `replace()`, where the statement has
          // no `replace()` and no interpolation at all.
          //
          // Dangerous markup still reports even when hardcoded, because there
          // the literal *is* the vector regardless of who wrote it.
          //
          // Allowlist, not blacklist. Excluding TemplateLiteral/BinaryExpression
          // silenced `res.send(req.query.name || '<p>fallback</p>')` and the
          // ternary form, where tainted input still reaches the sink — a false
          // negative is a worse outcome than the false positive being fixed.
          // The literal only earns the exemption when it IS the argument, so
          // any wrapper (`||`, `?:`, a call, a member access) falls through to
          // the normal checks below.
          // Concatenation of literals is still developer-authored. Requiring
          // the literal to be the *direct* argument left 34 findings across
          // express/examples alone, all of this shape:
          //
          //   res.send('<form method="post"><p>Check to <label>'
          //     + '<input type="checkbox" name="remember"/> remember me</label> '
          //     + '<input type="submit" value="Submit"/>.</p></form>');
          //
          // Zero variables, three string literals, reported three times.
          //
          // The walk only climbs `+` — a `||`, a ternary, a call or a member
          // access stops it, so the #441 false negatives stay closed: in
          // `res.send(req.query.name || '<p>fallback</p>')` the literal never
          // reaches an argument position on its own, and in
          // `res.send('<div>' + req.query.name + '</div>')` the concatenation
          // is reached but contains a non-literal leaf.
          const enclosingArgument = (
            literal: TSESTree.Node,
          ): TSESTree.Node | undefined => {
            // A literal always sits below a statement, and the climb stops at
            // every statement, so `parent` is never undefined here.
            let current = literal;
            let parent = current.parent as TSESTree.Node;
            // Climb the text-composing nodes only: `+`, and the
            // `[...] .join(sep)` triple (ArrayExpression → the `.join` member
            // → its call). Anything else — `||`, `?:`, a member access, a
            // call on a value — stops the climb, which is what keeps the
            // #441 false negatives closed.
            for (;;) {
              if (
                parent.type === 'BinaryExpression' &&
                parent.operator === '+'
              ) {
                current = parent;
              } else if (parent.type === 'ArrayExpression') {
                current = parent;
              } else if (
                // `res.send({ error: "Sorry, can't find that" })` — an object
                // argument is serialised as JSON and served as
                // application/json, so an apostrophe in it is not markup. The
                // literal was reported because `'` is in `dangerousChars`.
                // (Under an ObjectExpression `current` is always a Property:
                // the climb never passes a SpreadElement.)
                parent.type === 'Property' ||
                parent.type === 'ObjectExpression'
              ) {
                current = parent;
              } else if (
                // TypeScript wrappers are transparent: `[…] satisfies Block[]`
                // is the array, not something else. The climb stopped at them,
                // so the literal fell through to the dangerous-character check
                // and the apostrophe reported again — on
                // vercel/example-marketplace-integration, twice, AFTER the
                // ArrayExpression arm was supposed to have closed it. The unit
                // test written for that fix used a bare array and passed,
                // which is why the real file is the one that settles it.
                parent.type === AST_NODE_TYPES.TSSatisfiesExpression ||
                parent.type === AST_NODE_TYPES.TSAsExpression ||
                parent.type === AST_NODE_TYPES.TSNonNullExpression ||
                parent.type === AST_NODE_TYPES.TSTypeAssertion
              ) {
                current = parent;
              } else if (
                parent.type === 'MemberExpression' &&
                parent.object === current &&
                propertyName(parent) === 'join'
              ) {
                current = parent;
              } else if (
                parent.type === 'CallExpression' &&
                parent.callee === current
              ) {
                current = parent;
              } else {
                break;
              }
              parent = current.parent as TSESTree.Node;
            }
            // `el.innerHTML = '<a>' + '<b>'`: the same position as a call
            // argument, one assignment up.
            if (
              parent.type === 'AssignmentExpression' &&
              parent.right === current &&
              parent.left.type === 'MemberExpression' &&
              // @vocabulary WHATWG DOM
              namesOneOf(propertyName(parent.left), ['innerHTML', 'outerHTML'])
            ) {
              return current;
            }
            if (
              parent.type === 'CallExpression' &&
              (parent as TSESTree.CallExpression).arguments.includes(
                current as TSESTree.CallExpressionArgument,
              )
            ) {
              return current;
            }
            return undefined;
          };

          const argument = enclosingArgument(node as TSESTree.Node);
          const isBareLiteral = argument !== undefined && isSafeText(argument);
          const hasDangerousMarkup =
            /<script[\s>]|<\/script>|\son\w+\s*=|javascript:/i.test(text);
          if (isBareLiteral && !hasDangerousMarkup) {
            return;
          }

          // Check if string contains dangerous characters without proper escaping
          const hasDangerousChars = dangerousChars.some((char) =>
            text.includes(char),
          );
          const hasEscaping =
            text.includes('&lt;') ||
            text.includes('&gt;') ||
            text.includes('&quot;') ||
            text.includes('&#x27;') ||
            text.includes('&amp;');

          if (hasDangerousChars && !hasEscaping) {
            if (safetyChecker.isSafe(node, context)) {
              return;
            }

            if (sinkCall !== undefined) reportedLiterals.add(sinkCall);
            context.report({
              node,
              messageId: 'unsafeReplaceSanitization',
              data: {
                filePath: filename,
                line: String(node.loc?.start.line ?? 0),
              },
            });
          }
        }
      },
    };
  },
});
