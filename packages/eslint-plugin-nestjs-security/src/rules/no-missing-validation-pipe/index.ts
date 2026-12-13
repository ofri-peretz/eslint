/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-missing-validation-pipe
 * Requires ValidationPipe for DTO parameters
 * CWE-20: Improper Input Validation
 *
 * @see https://cwe.mitre.org/data/definitions/20.html
 * @see https://docs.nestjs.com/techniques/validation
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  objectKeyName,
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  isTestFilePath,
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';
import {
  decoratorCall,
  decoratorName,
  enclosingClass,
  expressionName,
  findDecorator,
  INPUT_DECORATORS,
  isControllerClass,
  isModuleExport,
  isRouteHandler,
} from '../../utils/nest-ast';
import { getProjectContext } from '../../utils/project-context';
import {
  hasParserServices,
  getParserServices,
  resolveModuleBinding,
  valueFollow,
} from '@interlace/eslint-devkit';
import type ts from 'typescript';
import { loadTypeScript } from '../../utils/typescript-peer';
import { fileUsesNestjs } from '../../utils/nestjs-evidence';

type MessageIds =
  | 'missingValidation'
  | 'undecoratedDto'
  | 'schemaWithoutPipe'
  | 'shapeWithoutClass'
  | 'validationPipeWithoutMetadata';

/**
 * Packages whose pipes validate a request against a Zod schema. A pipe is
 * theirs by the module it was imported from, never by its spelling.
 */
const ZOD_PIPE_MODULE = /^(nestjs-zod|@anatine\/zod-nestjs)(\/|$)/;

/** A pipe a decorator can install, and how to recognise it from its binding. */
interface PipeRef {
  /** Spelling accepted when the binding cannot be traced to any import. */
  name: string;
  matches(target: TSESTree.Node, scope: TSESLint.Scope.Scope): boolean;
}

/**
 * The validation pipe: `ValidationPipe` from `@nestjs/common`, or a pipe a Zod
 * package exports (`ZodValidationPipe` from `nestjs-zod` or
 * `@anatine/zod-nestjs`). The import decides; a same-named class from
 * anywhere else is not one.
 */
const VALIDATION_PIPE: PipeRef = {
  name: 'ValidationPipe',
  matches: (target, scope) => {
    if (isModuleExport(target, scope, '@nestjs/common', 'ValidationPipe')) {
      return true;
    }
    const binding = resolveModuleBinding(target, scope);
    return (
      binding !== undefined &&
      ZOD_PIPE_MODULE.test(binding.module) &&
      binding.path.length === 1 &&
      binding.path[0].endsWith('Pipe')
    );
  },
};

/** `app.useGlobalPipes(…)` or an `APP_PIPE` provider — the project scan's own test. */
const GLOBAL_PIPE_REGISTRATION = /\buseGlobalPipes\s*\(|\bAPP_PIPE\b/;

export interface Options {
  /** Allow in test files. Default: true */
  allowInTests?: boolean;
  /** Skip rule if global ValidationPipe is configured in main.ts. Default: false */
  assumeGlobalPipes?: boolean;
  /**
   * Require an explicit @UsePipes(ValidationPipe) on every route that binds a
   * DTO, rather than only flagging shapes a global pipe cannot validate.
   * Default: false.
   *
   * Most NestJS apps register `app.useGlobalPipes(new ValidationPipe())` or an
   * `APP_PIPE` provider — 5 of the 8 real applications we measured do — and a
   * global pipe validates `@Body() dto: CreateUserDto` perfectly well. Demanding
   * a per-route pipe on top of that reported ~465 correctly-validated handlers.
   * Enable this only if your project deliberately avoids global pipes.
   */
  requireExplicitPipe?: boolean;
  /**
   * Scan the project for a pipe registered app-wide via `APP_PIPE` or `app.useGlobalPipes()`,
   * and stay quiet when one is found. Default: true.
   *
   * The registration lives in a different file from the route, so a
   * single-file rule cannot see it — this is the cross-file scan that
   * makes the difference between silence and reporting a correctly
   * configured application.
   */
  detectGlobalPipes?: boolean;
  /**
   * Treat the build as emitting decorator metadata whatever the project scan
   * reads. Default: false. For a build the scan cannot see, or a project that
   * gives every validated parameter its own
   * `new ValidationPipe({ expectedType: Dto })`.
   */
  assumeDecoratorMetadata?: boolean;
}

type RuleOptions = [Options?];

/** A route parameter this rule reads: a named binding or a destructured object. */
type InputParam = TSESTree.Identifier | TSESTree.ObjectPattern;

/** How a parameter is named in a message. */
function paramLabel(param: InputParam): string {
  if (param.type === AST_NODE_TYPES.Identifier) return param.name;
  const names = param.properties.map((p) =>
    p.type === AST_NODE_TYPES.Property &&
    p.value.type === AST_NODE_TYPES.Identifier
      ? p.value.name
      : '…',
  );
  return `{ ${names.join(', ')} }`;
}

/**
 * The type checker and the TypeScript module, when the file was parsed with
 * type information; null otherwise.
 *
 * Type information is optional. Without `parserOptions.project` the rule keeps
 * its syntax-only behaviour exactly; with it, one more question becomes
 * answerable. TypeScript is loaded lazily, only once parser services exist,
 * so the emitted output carries no top-level `require("typescript")` — this
 * package does not depend on it.
 */
function typeInformation(context: TSESLint.RuleContext<string, RuleOptions>): {
  services: ReturnType<typeof getParserServices>;
  checker: ts.TypeChecker;
  tsm: typeof ts;
} | null {
  if (!hasParserServices(context)) return null;
  const services = getParserServices(context);
  const tsm = loadTypeScript();
  // `hasParserServices` already proved a program exists.
  const program = services.program as ts.Program;
  // Null only where TypeScript is not installed, which parser services rule out.
  return tsm && { services, checker: program.getTypeChecker(), tsm };
}

export const noMissingValidationPipe = createRule<RuleOptions, MessageIds>({
  name: 'no-missing-validation-pipe',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-nestjs-security/docs/rules/no-missing-validation-pipe.md',
      description: 'Requires ValidationPipe for DTO input parameters',
      cwe: 'CWE-20',
      cvss: 8.6,
    },
    messages: {
      // `missingValidation` is declared first because it is the rule's primary
      // finding, and security-cvss-docs-consistency reads the FIRST message
      // carrying a CVSS token as the one meta.docs.cvss must match. The
      // secondary undecoratedDto finding scores lower (7.5) on purpose; when it
      // sat first, the lock compared the wrong message against docs.cvss=8.6.
      missingValidation: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Missing Input Validation',
        cwe: 'CWE-20',
        cvss: 8.6,
        description:
          'Parameter {{param}} receives user input without ValidationPipe',
        severity: 'HIGH',
        fix: 'Add @UsePipes(ValidationPipe) or use global validation: app.useGlobalPipes(new ValidationPipe())',
        documentationLink: 'https://docs.nestjs.com/techniques/validation',
      }),
      undecoratedDto: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'DTO Carries No Validation Rules',
        cwe: 'CWE-20',
        owasp: 'A03:2021',
        cvss: 7.5,
        description:
          '{{param}} is typed as {{dto}}, and {{dto}} declares no class-validator decorators — a ValidationPipe has nothing to enforce, so every property of the request body passes through unchecked',
        severity: 'HIGH',
        // Both halves, because this branch reports before the global-pipe
        // check and so fires whether or not a pipe exists. Decorators with no
        // pipe to run them validate exactly as much as a pipe with no
        // decorators — nothing.
        fix: 'Decorate the DTO properties (@IsString() name: string;) AND apply a ValidationPipe — app.useGlobalPipes(new ValidationPipe()) or @UsePipes(new ValidationPipe()). Neither half validates anything on its own.',
        documentationLink: 'https://docs.nestjs.com/techniques/validation',
      }),
      shapeWithoutClass: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Input Typed Without a Class',
        cwe: 'CWE-20',
        owasp: 'A03:2021',
        cvss: 8.6,
        description:
          '{{param}} has no class type, so the ValidationPipe registered globally has no metatype to validate against and passes the value through unchecked',
        severity: 'HIGH',
        fix: 'Declare a DTO class with class-validator decorators (class RedeemCouponDto { @IsString() couponCode: string }) and type the parameter with it',
        documentationLink: 'https://docs.nestjs.com/techniques/validation',
      }),
      schemaWithoutPipe: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Schema Declared But Never Enforced',
        cwe: 'CWE-20',
        owasp: 'A03:2021',
        cvss: 8.6,
        description:
          '{{param}} declares a schema, but no StandardSchemaValidationPipe runs on this route — the decorator only attaches the schema as metadata, so the input reaches the handler unvalidated',
        severity: 'HIGH',
        fix: 'Register the pipe that reads the schema: app.useGlobalPipes(new StandardSchemaValidationPipe()), or @UsePipes(StandardSchemaValidationPipe) on the controller or handler',
        documentationLink: 'https://docs.nestjs.com/techniques/validation',
      }),
      validationPipeWithoutMetadata: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'ValidationPipe Without Decorator Metadata',
        cwe: 'CWE-20',
        owasp: 'A03:2021',
        cvss: 8.6,
        description:
          'This ValidationPipe is registered, but the build does not emit decorator metadata, so no parameter has a metatype and the pipe returns every value unvalidated',
        severity: 'HIGH',
        fix: 'Set "emitDecoratorMetadata": true in the tsconfig the build reads (or jsc.transform.decoratorMetadata in .swcrc), or give each validated parameter its own pipe: @Body(new ValidationPipe({ expectedType: CreateUserDto }))',
        documentationLink: 'https://docs.nestjs.com/techniques/validation',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowInTests: { type: 'boolean', default: true },
          detectGlobalPipes: {
            type: 'boolean',
            default: true,
            description:
              'Look for a globally registered ValidationPipe before reporting',
          },
          assumeGlobalPipes: {
            type: 'boolean',
            default: false,
            description:
              'Assume a global ValidationPipe exists even if none is found',
          },
          requireExplicitPipe: {
            type: 'boolean',
            default: false,
            description:
              'Require a per-handler pipe even when a global one is registered',
          },
          assumeDecoratorMetadata: {
            type: 'boolean',
            default: false,
            description:
              'Assume the build emits decorator metadata even if the project scan reads that it does not',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      allowInTests: true,
      assumeGlobalPipes: false,
      detectGlobalPipes: true,
      requireExplicitPipe: false,
      assumeDecoratorMetadata: false,
    },
  ],
  create(context: TSESLint.RuleContext<MessageIds, RuleOptions>, [options]) {
    // Registering no visitors is both the gate and the cheap path: a file
    // that does not use this SDK does no work at all.
    if (!fileUsesNestjs(context.sourceCode.ast)) return {};

    // Merged with `defaultOptions` before `create` runs.
    const {
      allowInTests,
      assumeGlobalPipes,
      detectGlobalPipes,
      requireExplicitPipe,
      assumeDecoratorMetadata,
    } = options as Required<Options>;

    if (allowInTests && isTestFilePath(context.filename)) {
      return {};
    }

    const types = typeInformation(context);

    // The registration lives in another file, so this is the only way a
    // single-file rule can know it exists. Without it the rule reports every
    // route of a correctly-configured application.
    //
    // It suppresses per parameter, not per file. Returning early here also hid
    // `any`, `unknown`, `object`, type literals and unannotated inputs — the
    // shapes carrying no runtime metatype, which a global pipe passes straight
    // through exactly as a local one would. A global registration is evidence
    // about typed DTOs and about nothing else — and that holds equally for one
    // the user tells us about with `assumeGlobalPipes`, which used to switch
    // the whole rule off.
    //
    // A registration in this very file counts too: it is visible without the
    // scan, which reads files from disk and so misses an unsaved buffer.
    const hasGlobalPipe =
      assumeGlobalPipes ||
      (detectGlobalPipes &&
        (GLOBAL_PIPE_REGISTRATION.test(context.sourceCode.text) ||
          getProjectContext(context).hasGlobalValidationPipe));

    /**
     * Whether @UsePipes(...) on this node installs the named `@nestjs/common`
     * pipe. Accepts `Pipe`, `new Pipe(...)` and `common.Pipe`.
     */
    function usesPipe(
      decorators: TSESTree.Decorator[] | undefined,
      pipe: PipeRef,
    ): boolean {
      const dec = findDecorator(decorators, 'UsePipes');
      const call = dec ? decoratorCall(dec) : null;
      if (!call) return false;
      return call.arguments.some((arg) => {
        const target =
          arg.type === AST_NODE_TYPES.NewExpression ? arg.callee : arg;
        const scope = context.sourceCode.getScope(arg);
        // A pipe hung off an object this file cannot trace (`ns.ValidationPipe`
        // with no `ns` import) gets the benefit of the doubt: this check only
        // ever silences, and a guess here costs a false positive.
        if (
          resolveModuleBinding(target, scope) === undefined
            ? expressionName(target) === pipe.name
            : pipe.matches(target, scope)
        ) {
          return true;
        }
        // `const pipe = new ZodValidationPipe(schema); @UsePipes(pipe)`: the
        // instance is read where it was built.
        const built = valueFollow.follow(
          valueFollow.valueAt(arg, valueFollow.envOf(context)),
        );
        return (
          built.node.type === AST_NODE_TYPES.NewExpression &&
          pipe.matches(built.node.callee, built.env.scopeOf(built.node.callee))
        );
      });
    }

    /**
     * Whether `node`, read where it was written, installs the named pipe:
     * `UsePipes(new ValidationPipe())`, or `applyDecorators(…)` composing one.
     * `env` is the file the node sits in, which for a helper imported from
     * another module is that module, so its own imports decide the names.
     */
    function installsPipe(
      start: valueFollow.Value,
      pipe: PipeRef,
      depth = 0,
    ): boolean {
      // `const D = applyDecorators(D)` would otherwise never end.
      if (depth > 2) return false;
      const { node, env } = valueFollow.follow(start);
      if (node.type !== AST_NODE_TYPES.CallExpression) return false;
      const scope = env.scopeOf(node);
      if (isModuleExport(node.callee, scope, '@nestjs/common', 'UsePipes')) {
        return node.arguments.some((arg) => {
          const target =
            arg.type === AST_NODE_TYPES.NewExpression ? arg.callee : arg;
          return pipe.matches(target, env.scopeOf(target));
        });
      }
      return (
        isModuleExport(
          node.callee,
          scope,
          '@nestjs/common',
          'applyDecorators',
        ) &&
        node.arguments.some((arg) =>
          installsPipe(valueFollow.valueAt(arg, env), pipe, depth + 1),
        )
      );
    }

    /**
     * Whether a decorator on this node is the project's own helper around
     * `UsePipes`:
     *
     *   export function UseValidationPipe(options?: ValidationPipeOptions) {
     *     return UsePipes(new ValidationPipe(options));
     *   }
     *
     * The helper is followed to its definition, in this file or across
     * relative imports and `export *` barrels, and read there; its name says
     * nothing. Ever Gauzy wraps its pipe this way on 1,386 route parameters, and
     * every one was reported as unvalidated. A helper this cannot reach (a path
     * alias, a package) is not assumed to validate.
     */
    function wrapsPipe(
      decorators: TSESTree.Decorator[],
      pipe: PipeRef,
    ): boolean {
      const env = valueFollow.envOf(context);
      return decorators.some((dec) => {
        const call = decoratorCall(dec);
        const callee = call ? call.callee : dec.expression;
        if (callee.type !== AST_NODE_TYPES.Identifier) return false;
        const helper = valueFollow.follow(valueFollow.valueAt(callee, env));
        // `@UseValidation` with `export const UseValidation = UsePipes(…)`.
        if (!call) return installsPipe(helper, pipe);
        const fn = helper.node;
        if (
          fn.type !== AST_NODE_TYPES.FunctionDeclaration &&
          fn.type !== AST_NODE_TYPES.FunctionExpression &&
          fn.type !== AST_NODE_TYPES.ArrowFunctionExpression
        )
          return false;
        // Every way out of the helper must install the pipe.
        const results = valueFollow.returnedValues(fn);
        return (
          results !== null &&
          results.every((result) =>
            installsPipe(valueFollow.valueAt(result, helper.env), pipe),
          )
        );
      });
    }

    /** Built-ins that coerce a scalar and cannot validate a DTO's shape. */
    const TRANSFORM_ONLY_PIPE = /^(Parse\w*Pipe|DefaultValuePipe)$/;

    /**
     * The pipe NestJS 12 ships to enforce a `schema` option. Nothing else reads
     * the option: `ValidationPipe` validates a class and ignores it.
     */
    const SCHEMA_PIPE = 'StandardSchemaValidationPipe';
    const SCHEMA_PIPE_REF: PipeRef = {
      name: SCHEMA_PIPE,
      matches: (target, scope) =>
        isModuleExport(target, scope, '@nestjs/common', SCHEMA_PIPE),
    };

    /**
     * What a parameter decorator's arguments say: the pipes it carries, and
     * whether it declares a Standard Schema (NestJS 12).
     *
     * `@Body()` / `@Body('key')` carry nothing; `@Body(SomePipe)`,
     * `@Body(new ValidationPipe())` and `@Body('key', SomePipe)` carry a pipe.
     * A static string is the property key; every other argument is a pipe, with
     * one exception: an options object, `{ schema, pipes }`. That object
     * is not a pipe. Its `pipes` are, and its `schema` is metadata that only
     * `StandardSchemaValidationPipe` enforces.
     */
    function readInputDecorator(decorator: TSESTree.Decorator): {
      pipes: TSESTree.Node[];
      hasSchema: boolean;
      keyed: boolean;
    } {
      const pipes: TSESTree.Node[] = [];
      let hasSchema = false;
      let keyed = false;
      decoratorCall(decorator)?.arguments.forEach((arg) => {
        // `'key'` and `` `key` `` are the same property key — and a string is
        // never a pipe, wherever it sits.
        if (staticString(arg) !== null) {
          keyed = true;
          return;
        }
        if (arg.type !== AST_NODE_TYPES.ObjectExpression) {
          pipes.push(arg);
          return;
        }
        const entries = new Map(
          arg.properties.map((p): [string | null, TSESTree.Node] =>
            p.type === AST_NODE_TYPES.Property
              ? [objectKeyName(p), p.value]
              : [null, p],
          ),
        );
        // An object with a `transform` member is itself a pipe (NestJS reads it
        // that way too), and a spread or computed key may carry anything —
        // both get the benefit of the doubt a pipe gets.
        if (entries.has(null) || entries.has('transform')) {
          pipes.push(arg);
          return;
        }
        hasSchema ||= entries.has('schema');
        const listed = entries.get('pipes');
        if (listed) {
          pipes.push(
            ...(listed.type === AST_NODE_TYPES.ArrayExpression
              ? listed.elements.flatMap((element) => element ?? [])
              : [listed]),
          );
        }
      });
      return { pipes, hasSchema, keyed };
    }

    /**
     * Type shapes that carry no runtime class, so a ValidationPipe — global or
     * local — has no metatype to validate against and passes the value straight
     * through. Dangerous regardless of how the project configures validation.
     */
    const UNVALIDATABLE_TYPES = new Set<string>([
      AST_NODE_TYPES.TSAnyKeyword,
      AST_NODE_TYPES.TSUnknownKeyword,
      AST_NODE_TYPES.TSObjectKeyword,
      AST_NODE_TYPES.TSTypeLiteral,
      AST_NODE_TYPES.TSMappedType,
    ]);

    /**
     * Whether a ValidationPipe could validate this parameter at all.
     * An absent annotation is the worst case: no metatype, nothing to check.
     */
    function isUnvalidatable(param: InputParam): boolean {
      const annotation = param.typeAnnotation?.typeAnnotation;
      if (!annotation) return true;
      return UNVALIDATABLE_TYPES.has(annotation.type);
    }

    /** Type nodes the framework already coerces, plus the nullish members. */
    const SCALAR_TYPES = new Set<string>([
      AST_NODE_TYPES.TSStringKeyword,
      AST_NODE_TYPES.TSNumberKeyword,
      AST_NODE_TYPES.TSBooleanKeyword,
      AST_NODE_TYPES.TSUndefinedKeyword,
      AST_NODE_TYPES.TSNullKeyword,
      AST_NODE_TYPES.TSLiteralType,
    ]);

    /**
     * Whether a parameter's declared type is a scalar the framework already
     * coerces. A DTO type — or *no* type at all — still needs a pipe.
     *
     * Unions are unwrapped, because `@Query('error') error: string | undefined`
     * is an optional scalar query parameter, not an unvalidated object.
     */
    function isScalarTyped(param: InputParam): boolean {
      const annotation = param.typeAnnotation?.typeAnnotation;
      if (!annotation) return false;
      if (annotation.type === AST_NODE_TYPES.TSUnionType) {
        return annotation.types.every((t) => SCALAR_TYPES.has(t.type));
      }
      return SCALAR_TYPES.has(annotation.type);
    }

    /**
     * Whether the DTO a parameter is typed as declares any class-validator
     * rule.
     *
     * This is the question that could not be answered without type
     * information, and the reason `require-class-validator` was deleted: the
     * evidence lives in whichever file declares the DTO. With a checker the
     * declaration is reachable, and the decorator's *origin* is reachable too —
     * so a validator is identified by the module it came from rather than by a
     * list of names, which is what the name-list version kept getting wrong.
     *
     * Returns null when the answer is not knowable: no type information, an
     * unresolvable type, a declaration outside the project, or a class that
     * extends something. Null means abstain.
     */
    function dtoDeclaresValidators(
      param: InputParam,
    ): { dto: string; validated: boolean } | null {
      if (types === null) return null;
      const { services, checker, tsm } = types;
      const annotation = param.typeAnnotation?.typeAnnotation;
      if (annotation?.type !== AST_NODE_TYPES.TSTypeReference) return null;

      const tsNode = services.esTreeNodeToTSNodeMap.get(annotation);
      const type = checker.getTypeAtLocation(tsNode);
      // A `TSTypeReference` always resolves to a symbol; an `?? aliasSymbol`
      // fallback here was unreachable, and no fixture could be built that took
      // it. The undefined guard stays — unions and unresolvable names hit it.
      const symbol = type.getSymbol();
      if (symbol === undefined) return null;
      // `valueDeclaration`, not `declarations[0]`: it is the declaration that
      // exists at runtime, which is exactly what a pipe needs a metatype from.
      // It is also reachable both ways — a class has one, an interface or type
      // alias does not — where `declarations?.[0]` had an arm no fixture could
      // take, because a resolved symbol always has declarations.
      const declaration = symbol.valueDeclaration;
      if (declaration === undefined) return null;
      if (!tsm.isClassDeclaration(declaration)) return null;

      // A base class may carry the decorators, and this reads one level only —
      // so abstain on `extends`. Not on `implements`: an interface has no
      // decorators to inherit, and `class Dto implements Serializable {}` is a
      // common shape that was silently escaping the check.
      const extendsBase = declaration.heritageClauses?.some(
        (clause) => clause.token === tsm.SyntaxKind.ExtendsKeyword,
      );
      if (extendsBase === true) return null;
      // A DTO from a dependency is not ours to judge.
      if (declaration.getSourceFile().fileName.includes('node_modules')) {
        return null;
      }

      const dto = symbol.getName();
      const validated = declaration.members.some((member) =>
        decoratorsOf(member, tsm).some((d) =>
          isValidatorDecorator(d, tsm, checker),
        ),
      );
      return { dto, validated };
    }

    /**
     * Decorators on a class member.
     *
     * Through `ts.getDecorators`, not by filtering modifiers on a hardcoded
     * `SyntaxKind`. An inlined constant was wrong by one here — `Decorator` is
     * 171 in TypeScript 5.9, not 170 — and the failure mode was silent: no
     * decorators were ever found, so every DTO looked unvalidated and the two
     * invalid tests passed for the wrong reason.
     */
    function decoratorsOf(
      member: ts.ClassElement,
      tsm: typeof ts,
    ): readonly ts.Decorator[] {
      return tsm.canHaveDecorators(member)
        ? (tsm.getDecorators(member) ?? [])
        : [];
    }

    /**
     * Whether a decorator came from `class-validator`.
     *
     * Resolved through the checker to the file that declares it, so
     * `@IsString()` counts and `@ApiProperty()` — which documents a shape
     * without enforcing it — does not, whatever either is named.
     */
    function isValidatorDecorator(
      decorator: ts.Decorator,
      tsm: typeof ts,
      checker: ts.TypeChecker,
    ): boolean {
      const expression = decorator.expression;
      const callee = tsm.isCallExpression(expression)
        ? expression.expression
        : expression;
      const symbol = checker.getSymbolAtLocation(callee);
      // An imported binding points at the import statement; follow it to the
      // declaration so the *origin* decides, not the local name.
      const resolved =
        symbol !== undefined && symbol.flags & tsm.SymbolFlags.Alias
          ? checker.getAliasedSymbol(symbol)
          : symbol;
      // `valueDeclaration`: a decorator is called, so what it resolves to is a
      // value. A name that resolves to nothing has none.
      const declaration = resolved?.valueDeclaration;
      return (
        declaration !== undefined &&
        /[/\\]class-validator[/\\]/.test(declaration.getSourceFile().fileName)
      );
    }

    const isNestExport = (
      node: TSESTree.Node,
      module: string,
      name: string,
    ): boolean =>
      isModuleExport(node, context.sourceCode.getScope(node), module, name);
    const isValidationPipe = (node: TSESTree.Node): boolean =>
      isNestExport(node, '@nestjs/common', 'ValidationPipe');
    const reportWithoutMetadata = (node: TSESTree.Node): void => {
      if (assumeDecoratorMetadata) return;
      if (getProjectContext(context).emitsDecoratorMetadata !== 'no') return;
      context.report({ node, messageId: 'validationPipeWithoutMetadata' });
    };
    /** The value of the `key` property of `object`, in any static spelling. */
    const staticProperty = (
      object: TSESTree.ObjectExpression,
      key: string,
    ): TSESTree.Node | undefined =>
      object.properties.find(
        (p): p is TSESTree.Property =>
          p.type === AST_NODE_TYPES.Property && objectKeyName(p) === key,
      )?.value;

    /**
     * A `ValidationPipe` (class or instance) given no `expectedType`, on a
     * build without decorator metadata (design R4). Options it cannot read
     * (a reference, a spread, a computed key) get the benefit of the doubt.
     */
    const reportBlindPipe = (pipe: TSESTree.Node): void => {
      const created = pipe.type === AST_NODE_TYPES.NewExpression ? pipe : null;
      if (!isValidationPipe(created ? created.callee : pipe)) return;
      const options = created?.arguments[0];
      if (
        options === undefined ||
        (options.type === AST_NODE_TYPES.ObjectExpression &&
          options.properties.every((p) => {
            const key =
              p.type === AST_NODE_TYPES.Property ? objectKeyName(p) : null;
            return key !== null && key !== 'expectedType';
          }))
      )
        reportWithoutMetadata(pipe);
    };

    return {
      // `@UsePipes(new ValidationPipe())` on a handler or controller: the
      // route-scoped pipe is as blind as the global one without metadata.
      Decorator(node: TSESTree.Decorator) {
        const call = decoratorCall(node);
        if (!call || !isNestExport(call.callee, '@nestjs/common', 'UsePipes'))
          return;
        for (const arg of call.arguments) reportBlindPipe(arg);
      },
      // `app.useGlobalPipes(new ValidationPipe())` on a build that emits no
      // `design:paramtypes`: the pipe has no metatype for any parameter and
      // returns every value unchanged (nest v12.5.0 warns at startup). One
      // report per registration. Only a `no` reports; `unknown` abstains.
      CallExpression(node: TSESTree.CallExpression) {
        if (node.callee.type !== AST_NODE_TYPES.MemberExpression) return;
        if (propertyName(node.callee) !== 'useGlobalPipes') return;
        for (const arg of node.arguments) {
          if (arg.type !== AST_NODE_TYPES.NewExpression) continue;
          if (isValidationPipe(arg.callee)) reportWithoutMetadata(arg);
        }
      },
      // The same pipe registered as a provider:
      // `{ provide: APP_PIPE, useClass: ValidationPipe }` or
      // `{ provide: APP_PIPE, useValue: new ValidationPipe() }`.
      // ponytail: `useFactory` is not followed; its return is not visible here.
      ObjectExpression(node: TSESTree.ObjectExpression) {
        const provide = staticProperty(node, 'provide');
        if (!provide || !isNestExport(provide, '@nestjs/core', 'APP_PIPE'))
          return;
        const useClass = staticProperty(node, 'useClass');
        if (useClass && isValidationPipe(useClass))
          return reportWithoutMetadata(useClass);
        const useValue = staticProperty(node, 'useValue');
        if (
          useValue?.type === AST_NODE_TYPES.NewExpression &&
          isValidationPipe(useValue.callee)
        )
          reportWithoutMetadata(useValue);
      },
      MethodDefinition(node: TSESTree.MethodDefinition) {
        const cls = enclosingClass(node);
        if (!cls || !isControllerClass(cls)) return;
        if (!isRouteHandler(node)) return;

        // Skip if class or method has ValidationPipe
        if (
          usesPipe(cls.decorators, VALIDATION_PIPE) ||
          usesPipe(node.decorators, VALIDATION_PIPE) ||
          wrapsPipe(cls.decorators, VALIDATION_PIPE) ||
          wrapsPipe(node.decorators, VALIDATION_PIPE)
        )
          return;
        const routeSchemaPipe =
          usesPipe(cls.decorators, SCHEMA_PIPE_REF) ||
          usesPipe(node.decorators, SCHEMA_PIPE_REF);

        // TypeScript forbids decorating an overload, so a decorated route
        // handler always has a real body; both value shapes expose `params`.
        for (const declared of node.value.params) {
          // `@Body() dto: CreateDto = {}` binds the same input as the parameter
          // without a default: the decorator sits on the parameter, the name
          // and the type on its left-hand side.
          const param =
            declared.type === AST_NODE_TYPES.AssignmentPattern
              ? declared.left
              : declared;
          // `@Body() { email, password }: LoginDto` binds the same DTO as
          // `@Body() dto: LoginDto`; only its label differs.
          if (
            param.type !== AST_NODE_TYPES.Identifier &&
            param.type !== AST_NODE_TYPES.ObjectPattern
          ) {
            continue;
          }

          const inputDecorator = findDecorator(
            declared.decorators,
            INPUT_DECORATORS,
          );
          if (!inputDecorator) continue;

          // A parameter-scoped pipe validates or transforms the value, and it
          // does not have to be *the* ValidationPipe to do so.
          // `@Param('id', UserByIdPipe)` resolves the id to an entity and
          // throws when it cannot — NestJS's own samples spell it that way,
          // and matching the literal name `ValidationPipe` reported every one
          // of them. Two kinds of pipe do not count: the built-in `Parse*Pipe`
          // family coerces one scalar and cannot check a DTO's shape, and the
          // schema pipe validates only what a `schema` option tells it to.
          const { pipes, hasSchema, keyed } =
            readInputDecorator(inputDecorator);
          // A parameter's own ValidationPipe needs `expectedType` on a build
          // without decorator metadata (design R4); options it cannot read
          // (a reference, a spread, a computed key) get the benefit of the doubt.
          for (const pipe of pipes) reportBlindPipe(pipe);
          const pipeNames = pipes.map(expressionName);
          if (
            pipeNames.some(
              (name) => name !== SCHEMA_PIPE && !TRANSFORM_ONLY_PIPE.test(name),
            )
          ) {
            continue;
          }

          // NestJS 12: `@Body({ schema })` only attaches the schema. It is
          // enforced when StandardSchemaValidationPipe runs — on the parameter,
          // the route, the controller, or globally — and by nothing otherwise.
          // Checked before the scalar exemption: `@Param('id', { schema }) id:
          // number` is a constraint someone wrote and nothing applies.
          if (hasSchema) {
            if (
              pipeNames.includes(SCHEMA_PIPE) ||
              routeSchemaPipe ||
              (hasGlobalPipe && !requireExplicitPipe)
            ) {
              continue;
            }
            context.report({
              node: param,
              messageId: 'schemaWithoutPipe',
              data: {
                param: `@${decoratorName(inputDecorator)}() ${paramLabel(param)}`,
              },
            });
            continue;
          }

          // One named value, not an object of them. `@Param('id')` is a URL
          // path segment: always a string, whatever it is annotated as. An
          // unannotated `@Query('page') page = 1` is validated exactly as much
          // as `page: string`, which is exempt just below — leaving the type
          // off adds no exposure, and a ValidationPipe does nothing for a
          // primitive either way. On 79 NestJS repositories these two shapes
          // were 105 of this rule's 489 reports, every one of them advice to
          // add a pipe that would change nothing. A keyed `@Body('x')` is not
          // exempt: a body field is whatever JSON the client sent.
          const input = decoratorName(inputDecorator);
          if (
            keyed &&
            (input === 'Param' || (input === 'Query' && !param.typeAnnotation))
          ) {
            continue;
          }

          // Scalars are coerced by the framework.
          if (isScalarTyped(param)) continue;

          // With types available, a DTO that declares no rules is a pipe with
          // nothing to enforce — the same exposure as having no pipe at all,
          // and invisible without the checker.
          const dto = dtoDeclaresValidators(param);
          if (dto !== null && !dto.validated) {
            context.report({
              node: param,
              messageId: 'undecoratedDto',
              data: {
                param: `@${decoratorName(inputDecorator)}() ${paramLabel(param)}`,
                dto: dto.dto,
              },
            });
            continue;
          }

          // A global pipe validates a typed DTO wherever it is declared — but
          // it has no metatype to validate an unvalidatable shape against.
          // With no pipe anywhere, a typed DTO is as unvalidated as any other
          // input. `requireExplicitPipe` demands a per-route pipe regardless.
          if (hasGlobalPipe && !requireExplicitPipe && !isUnvalidatable(param))
            continue;

          // A pipe is there, and the parameter gives it nothing to work with:
          // say that, rather than ask for the pipe the project already has.
          context.report({
            node: param,
            messageId:
              hasGlobalPipe && isUnvalidatable(param)
                ? 'shapeWithoutClass'
                : 'missingValidation',
            data: {
              param: `@${decoratorName(inputDecorator)}() ${paramLabel(param)}`,
            },
          });
        }
      },
    };
  },
});
