/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License.
 */

/**
 * ESLint Rule: no-template-injection
 * CWE-94: Improper Control of Generation of Code (Code Injection via Templates)
 *
 * Detects server-side template engine calls where the template argument is
 * dynamic (not a string literal). An attacker who controls the template
 * string can execute arbitrary server-side code.
 *
 * Detection: structural-api + a NAMED untrusted source.
 *   Handlebars.compile(req.body.tpl)      — fires (request data)
 *   Handlebars.compile(userTemplate)      — fires (the name states provenance)
 *   Handlebars.compile('<h1>{{t}}</h1>')  — silent (string literal)
 *   Handlebars.compile(content)           — silent (nothing says where it came from)
 *   const { t } = req.body; ejs.render(t) — fires (a const is followed)
 *   Handlebars.compile(readFileSync('a.hbs')) — silent (the code names the file)
 *
 * Covered engines: Handlebars, EJS, Pug/Jade, Mustache, Nunjucks, Swig,
 *   Dust, doT, Lodash/Underscore `template`, and their common aliases.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  followConst,
  formatLLMMessage,
  isGlobalReference,
  isStaticExpression,
  MessageIcons,
  unwrapTypeSyntax,
  objectKeyName,
  propertyName,
  resolveModuleBinding,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'templateInjection';
type SourceCode = Readonly<TSESLint.SourceCode>;

export interface Options {
  /**
   * Receiver names that denote a server-side template engine. REPLACES the
   * built-in list. Default: DEFAULT_TEMPLATE_ENGINES
   */
  templateEngines?: string[];

  /** Extra template-engine receiver names, ON TOP of `templateEngines`. Default: [] */
  additionalTemplateEngines?: string[];

  /**
   * Identifier roots that denote an inbound request, matched as the exact ROOT
   * of a member chain. REPLACES the built-in list.
   * Default: DEFAULT_REQUEST_ROOTS
   */
  requestRoots?: string[];

  /** Extra request-object root names, ON TOP of `requestRoots`. Default: [] */
  additionalRequestRoots?: string[];

  /**
   * Request properties that carry caller-supplied data. REPLACES the built-in
   * list. Default: DEFAULT_REQUEST_PROPERTIES
   */
  requestProperties?: string[];

  /**
   * Extra request properties, ON TOP of `requestProperties` — hapi's `payload`
   * belongs here. Default: []
   */
  additionalRequestProperties?: string[];

  /**
   * Words with which an author states that a value came from outside, compared
   * as a WHOLE word of the identifier and never as a substring. REPLACES the
   * built-in list. Default: DEFAULT_UNTRUSTED_NAME_WORDS
   */
  untrustedNameWords?: string[];

  /** Extra untrusted-provenance words, ON TOP of `untrustedNameWords`. Default: [] */
  additionalUntrustedNameWords?: string[];
}

type RuleOptions = [Options?];

/** The four tunable word lists, resolved once per `create()`. */
interface Vocabulary {
  requestRoots: ReadonlySet<string>;
  requestProperties: ReadonlySet<string>;
  untrustedNameWords: ReadonlySet<string>;
}

/**
 * The compile-side entry points of the template engines this rule knows.
 *
 * @protocol-constant Each name is a published method on one of those engines —
 * `Handlebars.compile` / `.precompile`, `pug.compile`, `doT.template`,
 * `nunjucks.parse`, `consolidate.create`. The set is read ONLY after the
 * receiver has been matched against `templateEngines`, so it never judges a
 * bare `parse()` or `create()` in a consumer's own code; it is the engines'
 * call signatures, not a vocabulary. Making it editable would let a consumer
 * remove `compile` and go green on `Handlebars.compile(req.body.tpl)`, the
 * canonical CWE-94 shape, while a house engine is added through
 * `templateEngines` / `additionalTemplateEngines` instead.
 */
const TEMPLATE_COMPILE_METHODS = new Set([
  'compile',
  'precompile',
  'create',
  'parse',
  'template',
]);

/**
 * The render-side entry points of the same engines.
 *
 * @protocol-constant `render` (Mustache, nunjucks, dust), `renderFile` (ejs,
 * pug), `renderString` (nunjucks), `renderToString` and `renderTemplate` are
 * the published render signatures of the engines in `templateEngines`, and like
 * the compile set they are consulted only once the receiver is one of those
 * engines. A consumer who could edit the list could delete `render` and silence
 * the rule on `ejs.render(userTemplate)` — the shape it exists to find — or add
 * a generic method name and have every `x.build(dynamic)` on an engine object
 * reported as server-side template injection.
 */
const TEMPLATE_RENDER_METHODS = new Set([
  'render',
  'renderFile',
  'renderString',
  'renderToString',
  'renderTemplate',
]);

const ALL_TEMPLATE_METHODS = new Set([
  ...TEMPLATE_COMPILE_METHODS,
  ...TEMPLATE_RENDER_METHODS,
]);

/**
 * Receiver names that denote a server-side template engine.
 *
 * The gate is the binding's SPELLING, which is the conventional import name for
 * each of these libraries — so this is a DEFAULT, not a fixed surface. A
 * codebase that imports Handlebars as `hbs` adds it through
 * `additionalTemplateEngines`; one where `dust` or `swig` is an ordinary domain
 * noun drops it through `templateEngines`. Membership is exact either way.
 */
const DEFAULT_TEMPLATE_ENGINES = [
  'Handlebars',
  'handlebars',
  'ejs',
  'pug',
  'jade',
  'mustache',
  'Mustache',
  'nunjucks',
  'swig',
  'dust',
  'Dust',
  'doT',
  'consolidate',
];

/**
 * Engine packages, by npm specifier, whose module root exposes the compile and
 * render methods above.
 *
 * @protocol-constant Each entry is the published package of an engine the docs
 * list. A receiver that RESOLVES to one of them is the engine whatever the
 * local binding is called — `import hbs from 'handlebars'` and
 * `const { compile } = require('handlebars')` compile the same template as
 * `Handlebars.compile`, and name-matching alone missed both.
 */
const ENGINE_MODULES: ReadonlySet<string> = new Set([
  'handlebars',
  'ejs',
  'pug',
  'jade',
  'mustache',
  'nunjucks',
  'swig',
  'dustjs-linkedin',
  'dot',
  'consolidate',
]);

/**
 * Utility belts whose ONLY template entry point is `template`.
 *
 * @protocol-constant `_.template` compiles its string argument into a function
 * body, exactly as `Handlebars.compile` does. The rest of the belt is not a
 * template API — `_.create(proto)` builds an object — so these modules are
 * matched on `template` alone, and only through the import: `_` is far too
 * common a name to be evidence by itself.
 */
const TEMPLATE_UTILITY_MODULES: ReadonlySet<string> = new Set([
  'lodash',
  'lodash-es',
  'underscore',
]);

/**
 * Does the module-resolved `path` (export path from a module root) name a
 * template entry point of `module`? Only a direct method of the root counts.
 */
function isEngineMethod(module: string, path: readonly string[]): boolean {
  if (path.length !== 1) return false;
  const [method] = path as [string];
  if (TEMPLATE_UTILITY_MODULES.has(module)) return method === 'template';
  return ENGINE_MODULES.has(module) && ALL_TEMPLATE_METHODS.has(method);
}

/**
 * Identifier roots that denote an inbound request.
 *
 * Five English words standing in for provenance, so this is a DEFAULT: a
 * framework that names its request object something else is added through
 * `additionalRequestRoots`, and a codebase where `event` or `message` is an
 * ordinary domain noun drops it through `requestRoots`.
 */
const DEFAULT_REQUEST_ROOTS = ['req', 'request', 'ctx', 'event', 'message'];

/**
 * Properties of a request that carry caller-supplied data.
 *
 * Curated from the Express, Koa and Fastify request objects plus the Lambda
 * proxy event, so it is a DEFAULT: hapi's `request.payload` is added through
 * `additionalRequestProperties`, and `requestProperties` narrows it.
 */
const DEFAULT_REQUEST_PROPERTIES = [
  'query',
  'params',
  'body',
  'headers',
  'url',
  'path',
  'cookies',
  'data',
];

/**
 * Calls whose result is bytes from outside the program.
 *
 * @protocol-constant Two published surfaces and nothing else: `readFile` /
 * `readFileSync` from `node:fs`, and `text`, `json`, `arrayBuffer`, `formData`
 * and `blob` — the complete Body-mixin read methods the WHATWG Fetch standard
 * defines on a `Response` or `Request`. Every one returns bytes the program did
 * not author, which is the fact being asserted (a file the code names by a
 * fixed path is the exception, see `isFixedFileRead`); a consumer's domain cannot
 * disagree about what `Response.json()` returns. Making the set editable would
 * let a consumer delete `json` and lose `Handlebars.compile(await res.json())`,
 * a taint root the rule was written for, or add an ordinary method and treat
 * everything it returns as attacker-controlled.
 */
const READER_METHODS: ReadonlySet<string> = new Set([
  'readFile',
  'readFileSync',
  'text',
  'json',
  'arrayBuffer',
  'formData',
  'blob',
]);

/**
 * The readers above that open a file rather than a response body.
 *
 * @protocol-constant The two `node:fs` whole-file reads.
 */
const FILE_READERS: ReadonlySet<string> = new Set(['readFile', 'readFileSync']);

/**
 * Words with which an author states that a value came from outside.
 *
 * A name is weak evidence in general — `no-hardcoded-credentials` treats a
 * credential-ish name as necessary but not sufficient. Here it is the ONLY
 * evidence available at a call site, and these particular words are not
 * descriptions of a template's role (`content`, `template`, `tpl`, `source`)
 * but claims about its provenance.
 *
 * Eight English words that are the ONLY evidence on this path, so they are a
 * DEFAULT and not a fixed surface: a codebase where `client` means a customer
 * record or `payload` means an internal message body drops those through
 * `untrustedNameWords`, and one with its own provenance convention adds through
 * `additionalUntrustedNameWords`. Neither changes that the comparison is against
 * a WHOLE word of the split identifier.
 */
const DEFAULT_UNTRUSTED_NAME_WORDS = [
  'user',
  'untrusted',
  'attacker',
  'external',
  'remote',
  'client',
  'payload',
  'input',
];

/** Does this identifier or property name state that the value came from outside? */
function nameStatesUntrusted(name: string, vocabulary: Vocabulary): boolean {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/);
  return words.some((word) => vocabulary.untrustedNameWords.has(word));
}

/** What a walk needs, and where in the template argument it stands. */
interface Look {
  vocabulary: Vocabulary;
  sourceCode: SourceCode;
  /**
   * `argument`: inside a call's arguments, where a const is not followed.
   * `const`: past a const, where a name or an unproven file read is not enough.
   */
  at: 'template' | 'argument' | 'const';
}

/**
 * The initializer a never-reassigned variable was set from, and the keys read
 * out of it: `t` in `const { a: { t } } = x` is `x` at `a.t`.
 */
function declaredFrom(
  id: TSESTree.Identifier,
  sourceCode: SourceCode,
): { init: TSESTree.Expression; keys: string[] } | null {
  const variable = variableOf(id, sourceCode);
  if (variable?.defs.length !== 1) return null;
  const [definition] = variable.defs;
  if (
    definition.type !== 'Variable' ||
    definition.node.init === null ||
    variable.references.some((r) => r.isWrite() && r.init !== true)
  ) {
    return null;
  }
  const keys: string[] = [];
  for (
    let at: TSESTree.Node = definition.name;
    at !== definition.node;
    at = at.parent as TSESTree.Node
  ) {
    const key = at.type === AST_NODE_TYPES.Property ? objectKeyName(at) : null;
    if (key !== null) keys.unshift(key);
  }
  return { init: definition.node.init, keys };
}

/** Is this path fixed in the code: a constant, or built from constants? */
function isFixedPath(
  node: TSESTree.Node,
  sourceCode: SourceCode,
  depth = 0,
): boolean {
  if (depth > 6) return false;
  const path = followConst(node, sourceCode);
  const scope = sourceCode.getScope(path);
  if (isStaticExpression({ node: path, scope })) return true;
  if (
    path.type !== AST_NODE_TYPES.NewExpression &&
    path.type !== AST_NODE_TYPES.CallExpression
  ) {
    return false;
  }
  const module = resolveModuleBinding(path.callee, scope)?.module;
  const builds =
    module === undefined
      ? path.type === AST_NODE_TYPES.NewExpression &&
        path.callee.type === AST_NODE_TYPES.Identifier &&
        path.callee.name === 'URL' &&
        isGlobalReference(path.callee, sourceCode)
      : module === 'path' || module === 'url';
  return (
    builds && path.arguments.every((a) => isFixedPath(a, sourceCode, depth + 1))
  );
}

/** Does this call read, through `node:fs`, a file whose path the code fixes? */
function isFixedFileRead(
  node: TSESTree.CallExpression,
  sourceCode: SourceCode,
): boolean {
  const module = resolveModuleBinding(
    node.callee,
    sourceCode.getScope(node),
  )?.module;
  const [path] = node.arguments;
  return (
    (module === 'fs' || module === 'fs/promises') &&
    path !== undefined &&
    isFixedPath(path, sourceCode)
  );
}

/** Did the project's author write this value, in the code or in a fixed file? */
function isAuthored(
  init: TSESTree.Expression,
  sourceCode: SourceCode,
): boolean {
  const value = unwrapTypeSyntax(init);
  const read =
    value.type === AST_NODE_TYPES.AwaitExpression ? value.argument : value;
  return read.type === AST_NODE_TYPES.CallExpression
    ? isFixedFileRead(read, sourceCode)
    : isStaticExpression({ node: read, scope: sourceCode.getScope(read) });
}

/**
 * Name the untrusted source reaching this expression, or return null.
 *
 * The rule used to report every first argument that was not a string literal.
 * That is the shape of a dynamic template, not the meaning of an injectable
 * one, and it asserted an impact — "an attacker who controls the template can
 * execute arbitrary server-side code" — about an attacker it never located.
 * All three wild-corpus findings were build tooling compiling its own files:
 *
 *   tpl = Handlebars.compile(content)        okta-signin-widget Gruntfile.js:135, :202
 *   Handlebars.precompile(template)          …/babel-plugin-handlebars-inline-precompile/hbs.js:29
 *
 * `content` is a grunt file-processing callback parameter and `template` is a
 * babel-plugin argument. Neither is reachable by any attacker, and neither
 * could be resolved by any edit short of inlining the template.
 *
 * Same shape as `no-unsafe-regex-construction`'s `taintSource`: return the
 * NAME of the source found, so the report can say what it found.
 */
function untrustedSource(
  node: TSESTree.Node,
  look: Look,
  depth = 0,
): string | null {
  if (depth > 6) return null;

  // `x as string` reads exactly what `x` reads — the cast is erased at compile
  // time. Without this the walker falls through to its null/false default, and
  // Express types `req.query.q` as `string | string[] | ParsedQs | undefined`,
  // so a TypeScript handler MUST write the cast to compile. Every suite here
  // was written without one, which is why the gap survived review.
  const bare = unwrapTypeSyntax(node);
  if (bare !== node) return untrustedSource(bare, look, depth + 1);

  if (
    node.type === AST_NODE_TYPES.Identifier ||
    node.type === AST_NODE_TYPES.MemberExpression
  ) {
    return chainSource(node, [], look, depth);
  }

  if (node.type === AST_NODE_TYPES.TemplateLiteral) {
    for (const expression of node.expressions) {
      const found = untrustedSource(expression, look, depth + 1);
      if (found !== null) return found;
    }
    return null;
  }

  if (node.type === AST_NODE_TYPES.BinaryExpression && node.operator === '+') {
    return (
      untrustedSource(node.left as TSESTree.Node, look, depth + 1) ??
      untrustedSource(node.right, look, depth + 1)
    );
  }

  if (node.type === AST_NODE_TYPES.AwaitExpression) {
    return untrustedSource(node.argument, look, depth + 1);
  }

  // `req.query.tpl ?? DEFAULT`, `req.query.tpl || DEFAULT` and
  // `custom ? req.body.tpl : DEFAULT` each hand the engine the request's
  // template on some path. `a && b` can only yield `b` as a template: when
  // `a` short-circuits, its value is falsy, and a falsy template is empty.
  if (node.type === AST_NODE_TYPES.LogicalExpression) {
    return node.operator === '&&'
      ? untrustedSource(node.right, look, depth + 1)
      : (untrustedSource(node.left, look, depth + 1) ??
          untrustedSource(node.right, look, depth + 1));
  }
  if (node.type === AST_NODE_TYPES.ConditionalExpression) {
    return (
      untrustedSource(node.consequent, look, depth + 1) ??
      untrustedSource(node.alternate, look, depth + 1)
    );
  }

  if (node.type === AST_NODE_TYPES.CallExpression) {
    const { callee } = node;
    const reader =
      callee.type === AST_NODE_TYPES.Identifier
        ? callee.name
        : callee.type === AST_NODE_TYPES.MemberExpression
          ? propertyName(callee)
          : null;
    // Reading a file or a response body yields bytes from outside the program,
    // unless the file is one the code itself names.
    if (reader !== null && READER_METHODS.has(reader)) {
      if (isFixedFileRead(node, look.sourceCode)) return null;
      if (look.at !== 'const') return reader;
      // Held in a const, `readFileSync(file)` is how build tools load their own
      // templates and `$(el).text()` is a page element. An awaited body is a
      // response; a file counts when the request names it.
      if (!FILE_READERS.has(reader))
        return node.parent.type === AST_NODE_TYPES.AwaitExpression
          ? reader
          : null;
    } else if (look.at === 'const') {
      // `const tpl = await loadTemplate(req.params.id)` holds a stored
      // template the request picks, not text the request wrote.
      return null;
    }
    for (const argument of node.arguments) {
      if (argument.type === AST_NODE_TYPES.SpreadElement) continue;
      const found = untrustedSource(
        argument,
        look.at === 'const' ? look : { ...look, at: 'argument' },
        depth + 1,
      );
      if (found !== null) return found;
    }
  }

  return null;
}

/**
 * Judge `root.a.b`, then the same chain rewritten through the declaration of
 * its root: `t` from `const { t } = req.body` is `req.body.t`.
 */
function chainSource(
  node: TSESTree.Node,
  tail: readonly string[],
  look: Look,
  depth: number,
): string | null {
  if (depth > 6) return null;
  const { vocabulary, sourceCode, at } = look;
  const properties = [...tail];
  let root = unwrapTypeSyntax(node);
  while (root.type === AST_NODE_TYPES.MemberExpression) {
    // `req['body'].template` names the same chain `req.body.template` names.
    // A segment keyed at runtime names nothing and is skipped: the chain is
    // judged on what is left.
    const segment = propertyName(root);
    if (segment !== null) properties.unshift(segment);
    root = unwrapTypeSyntax(root.object);
  }
  if (root.type !== AST_NODE_TYPES.Identifier) {
    return at === 'const' && properties.length === 0
      ? untrustedSource(root, look, depth + 1)
      : null;
  }

  const chain = [root.name, ...properties];
  if (
    vocabulary.requestRoots.has(root.name) &&
    properties.some((property) => vocabulary.requestProperties.has(property))
  ) {
    return chain.join('.');
  }
  if (root.name === 'process' && properties[0] === 'argv')
    return 'process.argv';

  const declared = declaredFrom(root, sourceCode);
  // What a const holds outranks what its name says.
  if (
    declared !== null &&
    chain.length + declared.keys.length === 1 &&
    isAuthored(declared.init, sourceCode)
  ) {
    return null;
  }
  // A name is the weakest evidence here, so it counts only at the call site.
  if (
    at !== 'const' &&
    chain.some((part) => nameStatesUntrusted(part, vocabulary))
  ) {
    return chain.join('.');
  }
  if (declared === null || at === 'argument') return null;
  return chainSource(
    declared.init,
    [...declared.keys, ...properties],
    { ...look, at: 'const' },
    depth + 1,
  );
}

export const noTemplateInjection = createRule<RuleOptions, MessageIds>({
  name: 'no-template-injection',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-secure-coding/docs/rules/no-template-injection.md',
      description:
        'Disallow dynamic strings as template arguments to server-side template engines (CWE-94)',
      cwe: 'CWE-94',
      cvss: 9.8,
    },
    messages: {
      templateInjection: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Template Injection (CWE-94)',
        cwe: 'CWE-94',
        description:
          '{{engine}}.{{method}}() receives a dynamic string. An attacker who controls the template can execute arbitrary server-side code.',
        severity: 'CRITICAL',
        fix: 'Pass only string literals as templates. If the template must vary, load it from a trusted file system path, never from user input.',
        documentationLink:
          'https://portswigger.net/web-security/server-side-template-injection',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          templateEngines: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_TEMPLATE_ENGINES,
            description:
              'Receiver names that denote a server-side template engine, compared as an exact identifier name and never as a substring. Replaces the built-in list.',
          },
          additionalTemplateEngines: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Extra template-engine receiver names, on top of `templateEngines` — an alias import such as `hbs` belongs here.',
          },
          requestRoots: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_REQUEST_ROOTS,
            description:
              'Identifier roots that denote an inbound request, matched as the exact ROOT of a member chain. Replaces the built-in list.',
          },
          additionalRequestRoots: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Extra request-object root names, on top of `requestRoots`.',
          },
          requestProperties: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_REQUEST_PROPERTIES,
            description:
              'Request properties that carry caller-supplied data, matched as a whole segment of the member chain. Replaces the built-in list.',
          },
          additionalRequestProperties: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              "Extra request properties, on top of `requestProperties` — hapi's `request.payload` belongs here.",
          },
          untrustedNameWords: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_UNTRUSTED_NAME_WORDS,
            description:
              'Words with which an author states a value came from outside, compared as a WHOLE word of the split identifier and never as a substring. Replaces the built-in list.',
          },
          additionalUntrustedNameWords: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Extra untrusted-provenance words, on top of `untrustedNameWords`.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      templateEngines: DEFAULT_TEMPLATE_ENGINES,
      additionalTemplateEngines: [],
      requestRoots: DEFAULT_REQUEST_ROOTS,
      additionalRequestRoots: [],
      requestProperties: DEFAULT_REQUEST_PROPERTIES,
      additionalRequestProperties: [],
      untrustedNameWords: DEFAULT_UNTRUSTED_NAME_WORDS,
      additionalUntrustedNameWords: [],
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let engines: Set<string>;
    let vocabulary: Vocabulary;

    /**
     * The engine and method a call reaches, or null when it is not a template
     * entry point. A receiver whose NAME is a configured engine is one; so is a
     * receiver or callee that resolves to an engine package's export.
     */
    function engineCall(
      callee: TSESTree.Expression,
    ): { engineName: string; methodName: string } | null {
      const binding = resolveModuleBinding(
        callee,
        context.sourceCode.getScope(callee),
      );
      if (
        binding !== undefined &&
        isEngineMethod(binding.module, binding.path)
      ) {
        // `const { compile } = require('handlebars'); compile(tpl)` and
        // `const _ = require('lodash'); _.template(tpl)`.
        return {
          engineName:
            callee.type === AST_NODE_TYPES.MemberExpression &&
            callee.object.type === AST_NODE_TYPES.Identifier
              ? callee.object.name
              : binding.module,
          methodName: binding.path.join('.'),
        };
      }
      if (callee.type !== AST_NODE_TYPES.MemberExpression) return null;
      const { object } = callee;
      if (object.type !== AST_NODE_TYPES.Identifier) return null;
      // `Handlebars['compile'](tpl)` compiles the same template.
      const methodName = propertyName(callee);
      if (methodName === null) return null;
      if (!engines.has(object.name)) return null;
      if (!ALL_TEMPLATE_METHODS.has(methodName)) return null;
      return { engineName: object.name, methodName };
    }

    return {
      before() {
        // Read the raw user options rather than the defaults-merged parameter: the
        // merge always produces every key, so a `?? DEFAULT` on the merged object
        // would have one arm no configuration can reach.
        const options: Options = context.options[0] ?? {};

        engines = new Set([
          ...(options.templateEngines ?? DEFAULT_TEMPLATE_ENGINES),
          ...(options.additionalTemplateEngines ?? []),
        ]);
        vocabulary = {
          requestRoots: new Set([
            ...(options.requestRoots ?? DEFAULT_REQUEST_ROOTS),
            ...(options.additionalRequestRoots ?? []),
          ]),
          requestProperties: new Set([
            ...(options.requestProperties ?? DEFAULT_REQUEST_PROPERTIES),
            ...(options.additionalRequestProperties ?? []),
          ]),
          untrustedNameWords: new Set([
            ...(options.untrustedNameWords ?? DEFAULT_UNTRUSTED_NAME_WORDS),
            ...(options.additionalUntrustedNameWords ?? []),
          ]),
        };
      },
      CallExpression(node: TSESTree.CallExpression) {
        const { callee, arguments: args } = node;
        const target = engineCall(callee);
        if (target === null) return;
        const { engineName, methodName } = target;

        const firstArg = args[0];
        if (!firstArg) return;

        // A string literal or a zero-expression template is static text:
        // `untrustedSource` has no branch that reads either, so it returns null.
        // Being dynamic is not being attacker-controlled. See untrustedSource.
        if (
          untrustedSource(firstArg, {
            vocabulary,
            sourceCode: context.sourceCode,
            at: 'template',
          }) === null
        )
          return;

        context.report({
          node: firstArg,
          messageId: 'templateInjection',
          data: { engine: engineName, method: methodName },
        });
      },
    };
  },
});
