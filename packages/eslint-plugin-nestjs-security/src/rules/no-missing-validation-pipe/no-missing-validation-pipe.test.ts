import { RuleTester } from '@typescript-eslint/rule-tester';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { noMissingValidationPipe } from './index';

/**
 * Every fixture imports from NestJS, because the rules now abstain in files
 * that use no NestJS at all. Wrapping the arrays rather than editing each
 * fixture means one cannot be left behind — a fixture missing the import would
 * pass vacuously on the gate instead of exercising the detection it was written
 * for. A SIDE-EFFECT import, so it reserves no binding a fixture might declare.
 * `output` and errors[].suggestions[].output are prefixed too, because autofix
 * fixtures assert the whole file back.
 */
const asNest = (code: string): string => `import '@nestjs/common';\n${code}`;
type Suggestion = { output?: string | null };
type Case = {
  code: string;
  output?: string | null;
  errors?: ReadonlyArray<{ suggestions?: readonly Suggestion[] } | string>;
};
const nest = <T>(cases: T[]): T[] =>
  cases.map((c) => {
    if (typeof c === 'string') return asNest(c) as T;
    const t = c as Case;
    return {
      ...c,
      code: asNest(t.code),
      ...(typeof t.output === 'string' ? { output: asNest(t.output) } : {}),
      ...(t.errors
        ? {
            errors: t.errors.map((e) =>
              typeof e === 'string' || !e.suggestions
                ? e
                : {
                    ...e,
                    suggestions: e.suggestions.map((s) =>
                      typeof s.output === 'string'
                        ? { ...s, output: asNest(s.output) }
                        : s,
                    ),
                  },
            ),
          }
        : {}),
    } as T;
  });

const ruleTester = new RuleTester();

ruleTester.run('no-missing-validation-pipe', noMissingValidationPipe, {
  valid: nest([
    // nest-framework/.../hello.controller.ts:29 — a custom pipe resolves the id
    // to an entity and throws when it cannot. Matching the literal name
    // `ValidationPipe` reported every one of NestJS's own samples.
    `
      @Controller('users')
      class UsersController {
        @Get(':id')
        findOne(@Param('id', UserByIdPipe) user: any) {}
      }
    `,
    `
      @Controller('users')
      class UsersController {
        @Post()
        create(@Body(CustomValidationPipe) dto: any) {}
      }
    `,
    // A pipe built by a factory has no name to resolve. Unnameable is not the
    // same as absent — something is installed, so the rule abstains.
    `
      @Controller('users')
      class UsersController {
        @Post()
        create(@Body(buildPipe({ transform: true })) dto: any) {}
      }
    `,
    // Optional scalar query params are unions, not unvalidated objects.
    `
      @Controller('u')
      class UsersController {
        @Get()
        find(@Query('error') error: string | undefined) {}
      }
    `,
    // A literal union is still a scalar.
    `
      @Controller('u')
      class UsersController {
        @Get()
        find(@Query('sort') sort: 'asc' | 'desc') {}
      }
    `,
    // ========== VALID: Controller with class-level ValidationPipe ==========
    {
      name: 'the controller carries @UsePipes(ValidationPipe)',
      code: `
        @Controller('users')
        @UsePipes(ValidationPipe)
        class UsersController {
          @Post()
          create(@Body() dto: CreateUserDto) {}
        }
      `,
    },
    // ========== VALID: Controller with method-level ValidationPipe ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Post()
          @UsePipes(new ValidationPipe())
          create(@Body() dto: CreateUserDto) {}
        }
      `,
    },
    // ========== VALID: Route without @Body (GET request) ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
    },
    // ========== VALID: Non-controller class ==========
    {
      code: `
        class UsersService {
          create(dto: CreateUserDto) {}
        }
      `,
    },
    // ========== VALID: Primitive type parameters (string) ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get(':id')
          findOne(@Param('id') id: string) {}
        }
      `,
    },
    // ========== VALID: Test file ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Post()
          create(@Body() dto: CreateUserDto) {}
        }
      `,
      filename: 'users.controller.spec.ts',
    },
    // ========== VALID: assumeGlobalPipes: true ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Post()
          create(@Body() dto: CreateUserDto) {}
        }
      `,
      options: [{ assumeGlobalPipes: true }],
    },
    // ========== VALID: @Param with DTO type (but primitive-like usage) ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Delete(':id')
          remove(@Param('id') id: number) {}
        }
      `,
    },
    // ========== VALID: Primitive @Body type (unlikely but allowed) ==========
    {
      code: `
        @Controller('data')
        class DataController {
          @Post()
          process(@Body() data: boolean) {}
        }
      `,
    },
  ]),
  invalid: nest([
    // A global ValidationPipe cannot validate what carries no runtime class.
    // The early return that used to skip the whole file on a global
    // registration hid exactly these.
    {
      name: 'a @Body() typed `any` with no pipe to check it',
      code: `
        @Controller('users')
        class UsersController {
          @Post()
          create(@Body() payload: any) {}
        }
      `,
      errors: [{ messageId: 'missingValidation' }],
    },
    {
      code: `
        @Controller('users')
        class UsersController {
          @Post()
          create(@Body() payload) {}
        }
      `,
      errors: [{ messageId: 'missingValidation' }],
    },
    // ========== INVALID: Missing ValidationPipe with DTO body ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Post()
          create(@Body() dto: CreateUserDto) {}
        }
      `,
      options: [{ requireExplicitPipe: true }],
      errors: [{ messageId: 'missingValidation' }],
    },
    // ========== INVALID: Missing ValidationPipe with @Query DTO ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          search(@Query() query: SearchQueryDto) {}
        }
      `,
      options: [{ requireExplicitPipe: true }],
      errors: [{ messageId: 'missingValidation' }],
    },
    // ========== INVALID: Test file with allowInTests: false ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Post()
          create(@Body() dto: CreateUserDto) {}
        }
      `,
      filename: 'users.controller.spec.ts',
      options: [{ requireExplicitPipe: true, allowInTests: false }],
      errors: [{ messageId: 'missingValidation' }],
    },
  ]),
});

// Locks for the parameter-scoped pipe and the untyped-@Body false negative.
ruleTester.run(
  'no-missing-validation-pipe (parameter scope)',
  noMissingValidationPipe,
  {
    valid: nest([
      // A pipe applied directly to the parameter validates it.
      `
      @Controller('u')
      class UsersController {
        @Post()
        create(@Body(new ValidationPipe()) dto: CreateDto) {}
      }
    `,
      `
      @Controller('u')
      class UsersController {
        @Post()
        create(@Body(ValidationPipe) dto: CreateDto) {}
      }
    `,
    ]),
    invalid: nest([
      // FN-5: an untyped @Body is the most dangerous shape and was silent.
      {
        code: `
        @Controller('u')
        class UsersController {
          @Post()
          create(@Body() payload) {}
        }
      `,
        options: [{ requireExplicitPipe: true }],
        errors: [{ messageId: 'missingValidation' }],
      },
      // A pipe that is not a ValidationPipe does not validate.
      {
        code: `
        @Controller('u')
        class UsersController {
          @Post()
          create(@Body(new ParseIntPipe()) dto: CreateDto) {}
        }
      `,
        options: [{ requireExplicitPipe: true }],
        errors: [{ messageId: 'missingValidation' }],
      },
    ]),
  },
);

// The default targets shapes no ValidationPipe — global or local — can validate.
// 5 of 8 real applications we measured register a global pipe, so demanding a
// per-route pipe on a typed DTO reported ~465 correctly-validated handlers.
ruleTester.run(
  'no-missing-validation-pipe (unvalidatable shapes)',
  noMissingValidationPipe,
  {
    valid: nest([
      // A typed DTO IS validated by a global ValidationPipe.
      {
        name: 'a typed body DTO is validated by a global ValidationPipe',
        code: `
      @Controller('u')
      class UsersController {
        @Post()
        create(@Body() dto: CreateUserDto) {}
      }
    `,
        options: [{ assumeGlobalPipes: true }],
      },
      {
        name: 'a typed query DTO is validated by a global ValidationPipe',
        code: `
      @Controller('u')
      class UsersController {
        @Get()
        find(@Query() dto: SearchRequestDto) {}
      }
    `,
        options: [{ assumeGlobalPipes: true }],
      },
    ]),
    invalid: nest([
      // No annotation: the pipe has no metatype, so nothing is checked.
      {
        code: `
        @Controller('u')
        class UsersController {
          @Post()
          create(@Body() payload) {}
        }
      `,
        errors: [{ messageId: 'missingValidation' }],
      },
      // `any` is skipped by ValidationPipe.
      {
        code: `
        @Controller('u')
        class UsersController {
          @Post()
          create(@Body() payload: any) {}
        }
      `,
        errors: [{ messageId: 'missingValidation' }],
      },
      // An inline object type has no runtime class to validate against.
      {
        code: `
        @Controller('u')
        class UsersController {
          @Post()
          create(@Body() payload: { name: string }) {}
        }
      `,
        errors: [{ messageId: 'missingValidation' }],
      },
      // `object` / `unknown` likewise.
      {
        code: `
        @Controller('u')
        class UsersController {
          @Post()
          create(@Body() a: object, @Body() b: unknown) {}
        }
      `,
        errors: [
          { messageId: 'missingValidation' },
          { messageId: 'missingValidation' },
        ],
      },
    ]),
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// Quint fidelity model (benchmarks/suites/fidelity/models/nestjs-security)
// ─────────────────────────────────────────────────────────────────────────────
ruleTester.run(
  'no-missing-validation-pipe (fidelity)',
  noMissingValidationPipe,
  {
    valid: nest([
      {
        name: 'a renamed ValidationPipe in @UsePipes validates the route',
        code: `
        import { ValidationPipe as VP } from '@nestjs/common';
        @Controller('users')
        export class UsersController {
          @Post()
          @UsePipes(new VP())
          create(@Body() dto: CreateUserDto) { return dto; }
        }
      `,
        options: [{ detectGlobalPipes: false }],
      },
    ]),
    invalid: nest([
      {
        name: "the doc's ❌ example — a DTO body with no pipe anywhere — is reported",
        code: `
        @Controller('users')
        export class UsersController {
          @Post()
          create(@Body() dto: CreateUserDto) { return dto; }
        }
      `,
        options: [{ detectGlobalPipes: false }],
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a query DTO with no pipe anywhere is reported',
        code: `
        @Controller('users')
        export class UsersController {
          @Post()
          create(@Query() dto: CreateUserDto) { return dto; }
        }
      `,
        options: [{ detectGlobalPipes: false }],
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a ParseIntPipe in @UsePipes is not a ValidationPipe',
        code: `
        @Controller('users')
        export class UsersController {
          @Post()
          @UsePipes(new ParseIntPipe())
          create(@Body() dto: CreateUserDto) { return dto; }
        }
      `,
        options: [{ detectGlobalPipes: false }],
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'assumeGlobalPipes does not cover a shape no ValidationPipe can validate',
        code: `
        @Controller('users')
        export class UsersController {
          @Post()
          create(@Body() dto: any) { return dto; }
        }
      `,
        options: [{ assumeGlobalPipes: true }],
        errors: [{ messageId: 'shapeWithoutClass' }],
      },
      {
        // @source ghostfolio apps/api/src/app/endpoints/subscription/subscription.controller.ts:52
        // @found real-source scan
        name: 'a registered global pipe has no class to validate an inline body type against',
        code: `
        app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
        @Controller('subscription')
        export class SubscriptionController {
          @Post('redeem-coupon')
          redeemCoupon(@Body() { couponCode }: { couponCode: string }) {}
        }
      `,
        // The virtual file sits in this plugin's package, whose `tsx` build the
        // scan reads as emitting no metadata; that dimension is tested below.
        options: [{ assumeDecoratorMetadata: true }],
        errors: [{ messageId: 'shapeWithoutClass' }],
      },
      {
        name: 'with no pipe anywhere, an inline body type is reported as missing validation',
        code: `
        @Controller('subscription')
        export class SubscriptionController {
          @Post('redeem-coupon')
          redeemCoupon(@Body() { couponCode }: { couponCode: string }) {}
        }
      `,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'requireExplicitPipe demands a per-route pipe even when a global one is assumed',
        code: `
        @Controller('users')
        export class UsersController {
          @Post()
          create(@Body() dto: CreateUserDto) { return dto; }
        }
      `,
        options: [{ assumeGlobalPipes: true, requireExplicitPipe: true }],
        errors: [{ messageId: 'missingValidation' }],
      },
    ]),
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// Mutation audit 2026-11-02: each case pins one claim a surviving mutant broke.
// `detectGlobalPipes: false` keeps the repo's own files out of the answer.
// ─────────────────────────────────────────────────────────────────────────────
const route = (handler: string, decorators = ''): string => `
  @Controller('users')
  class UsersController {
    @Post()
    ${decorators}
    ${handler}
  }
`;
const NO_SCAN = [{ detectGlobalPipes: false }];
ruleTester.run(
  'no-missing-validation-pipe (mutation audit)',
  noMissingValidationPipe,
  {
    valid: nest([
      {
        name: 'a test file is skipped by default (allowInTests)',
        code: route(`create(@Body() dto: CreateUserDto) {}`),
        filename: 'users.controller.spec.ts',
        options: NO_SCAN,
      },
      {
        name: 'a space before the call parenthesis is still a useGlobalPipes call',
        code: `app.useGlobalPipes (new ValidationPipe());\n${route(`create(@Body() dto: CreateUserDto) {}`)}`,
        // The virtual file sits in this plugin's package, whose `tsx` build the
        // scan reads as emitting no metadata; that dimension is tested below.
        options: [{ assumeDecoratorMetadata: true }],
      },
      {
        name: 'a ValidationPipe listed after another pipe still validates the route',
        code: route(
          `create(@Body() dto: CreateUserDto) {}`,
          `@UsePipes(LoggingPipe, ValidationPipe)`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'a custom pipe whose name merely contains Parse…Pipe is a real pipe',
        code: route(
          `create(@Body(new ZodParsePipe(schema)) dto: CreateUserDto) {}`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'a pipe passed as the first argument is a pipe, not a property key',
        code: route(`create(@Body(UserPipe) dto: CreateUserDto) {}`),
        options: NO_SCAN,
      },
      {
        name: 'a method without an HTTP-method decorator is not a route',
        code: `
        @Controller('users')
        class UsersController {
          helper(@Body() dto: CreateUserDto) {}
        }
      `,
        options: NO_SCAN,
      },
    ]),
    invalid: nest([
      {
        name: 'a string property key is not a pipe',
        code: route(`create(@Body('user') user: CreateUserDto) {}`),
        options: NO_SCAN,
        errors: [
          { messageId: 'missingValidation', data: { param: '@Body() user' } },
        ],
      },
      {
        // @found mutation testing
        name: 'FN: a template-literal property key is a key, not a pipe',
        code: route('create(@Body(`user`) user: CreateUserDto) {}'),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a union with a non-scalar member is not a scalar',
        code: route(`create(@Body() payload: string | CreateUserDto) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        // @found mutation testing
        name: 'FN: a destructured DTO body with no pipe is unvalidated',
        code: route(`create(@Body() { email, password }: LoginDto) {}`),
        options: NO_SCAN,
        errors: [
          {
            messageId: 'missingValidation',
            data: { param: '@Body() { email, password }' },
          },
        ],
      },
    ]),
  },
);
ruleTester.run(
  'no-missing-validation-pipe (mutation audit, parameter shapes)',
  noMissingValidationPipe,
  {
    valid: nest([
      {
        name: 'a rest parameter binds no request input',
        code: route(`list(...args: unknown[]) {}`),
        options: NO_SCAN,
      },
      {
        name: 'an array-destructured parameter is not a shape this rule reads',
        code: route(`create(@Body() [first]: Item[]) {}`),
        options: NO_SCAN,
      },
      {
        name: 'a default-valued scalar parameter is still a scalar',
        code: route(`list(@Query('page') page: number = 1) {}`),
        options: NO_SCAN,
      },
    ]),
    invalid: nest([
      {
        name: 'a destructured rest element is labelled, not dropped',
        code: route(`create(@Body() { email, ...rest }: LoginDto) {}`),
        options: NO_SCAN,
        errors: [
          {
            messageId: 'missingValidation',
            data: { param: '@Body() { email, … }' },
          },
        ],
      },
      {
        name: 'a nested destructuring is labelled by a placeholder, not by a missing name',
        code: route(
          `create(@Body() { email, profile: { name } }: LoginDto) {}`,
        ),
        options: NO_SCAN,
        errors: [
          {
            messageId: 'missingValidation',
            data: { param: '@Body() { email, … }' },
          },
        ],
      },
      {
        // @found mutation testing
        name: 'FN: a default-valued DTO body with no pipe is unvalidated',
        code: route(`create(@Body() dto: CreateDto = {}) {}`),
        options: NO_SCAN,
        errors: [
          { messageId: 'missingValidation', data: { param: '@Body() dto' } },
        ],
      },
      {
        // @found mutation testing
        name: 'FN: a default-valued destructured body with no pipe is unvalidated',
        code: route(`create(@Body() { email }: LoginDto = {}) {}`),
        options: NO_SCAN,
        errors: [
          {
            messageId: 'missingValidation',
            data: { param: '@Body() { email }' },
          },
        ],
      },
    ]),
  },
);

/**
 * NestJS 12 Standard Schema. `@Body({ schema })` attaches the schema as
 * metadata and nothing more: `StandardSchemaValidationPipe#transform` is the
 * only reader (`if (!schema) return value`), and `ValidationPipe` never looks
 * at it. So the schema is enforced exactly when that pipe runs on the route.
 */
ruleTester.run(
  'no-missing-validation-pipe (NestJS 12 Standard Schema)',
  noMissingValidationPipe,
  {
    valid: nest([
      {
        name: 'a schema is enforced by the schema pipe on the controller',
        code: `
          @Controller('users')
          @UsePipes(StandardSchemaValidationPipe)
          class UsersController {
            @Post()
            create(@Body({ schema: createUserSchema }) body: any) {}
          }
        `,
        options: NO_SCAN,
      },
      {
        name: 'a schema is enforced by the schema pipe on the handler',
        code: route(
          `@UsePipes(new StandardSchemaValidationPipe()) create(@Body({ schema }) body) {}`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'a schema is enforced by the schema pipe listed in the same options',
        code: route(
          `create(@Body({ schema, pipes: [StandardSchemaValidationPipe] }) body) {}`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'a schema is enforced by the schema pipe passed after the options',
        code: route(
          `find(@Param('id', { schema }, new StandardSchemaValidationPipe()) id: number) {}`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'a schema is taken as enforced when a global pipe is registered',
        code: route(`create(@Body({ schema }) body: any) {}`),
        options: [{ assumeGlobalPipes: true }],
      },
      {
        name: 'a pipe listed in the options object is a parameter pipe',
        code: route(
          `create(@Body({ pipes: [UserByIdPipe] }) dto: CreateDto) {}`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'a pipe listed after a hole in the options list still counts',
        code: route(
          `create(@Body({ pipes: [, UserByIdPipe] }) dto: CreateDto) {}`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'a pipes list held in a variable gets the benefit of the doubt',
        code: route(`create(@Body({ pipes: bodyPipes }) dto: CreateDto) {}`),
        options: NO_SCAN,
      },
      {
        name: 'an object with a transform member is itself a pipe',
        code: route(
          `create(@Body({ transform: (value) => parse(value) }) dto: CreateDto) {}`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'an options object built from a spread may carry a pipe',
        code: route(`create(@Body({ ...bodyOptions }) dto: CreateDto) {}`),
        options: NO_SCAN,
      },
      {
        name: 'an options object with a computed key may carry a pipe',
        code: route(`create(@Body({ [key]: value }) dto: CreateDto) {}`),
        options: NO_SCAN,
      },
    ]),
    invalid: nest([
      {
        // @found NestJS 12 release notes, verified in standard-schema-validation.pipe.ts
        name: 'FN: a schema with no pipe to enforce it validates nothing',
        code: route(
          `create(@Body({ schema: createUserSchema }) body: CreateUserDto) {}`,
        ),
        options: NO_SCAN,
        errors: [
          { messageId: 'schemaWithoutPipe', data: { param: '@Body() body' } },
        ],
      },
      {
        // @found NestJS 12 release notes, verified in standard-schema-validation.pipe.ts
        name: 'FN: a schema on a scalar parameter is still a constraint nothing applies',
        code: route(
          `find(@Param('id', { schema: z.coerce.number().int() }) id: number) {}`,
        ),
        options: NO_SCAN,
        errors: [
          { messageId: 'schemaWithoutPipe', data: { param: '@Param() id' } },
        ],
      },
      {
        name: 'a Parse*Pipe beside the schema does not enforce the schema',
        code: route(
          `find(@Param('id', { schema, pipes: [ParseIntPipe] }) id: number) {}`,
        ),
        options: NO_SCAN,
        errors: [{ messageId: 'schemaWithoutPipe' }],
      },
      {
        name: 'requireExplicitPipe does not accept a global pipe for a schema either',
        code: route(`create(@Body({ schema }) body: any) {}`),
        options: [{ assumeGlobalPipes: true, requireExplicitPipe: true }],
        errors: [{ messageId: 'schemaWithoutPipe' }],
      },
      {
        name: 'the schema pipe with no schema to read validates nothing',
        code: route(
          `create(@Body(new StandardSchemaValidationPipe()) dto: CreateDto) {}`,
        ),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'the schema pipe on the route validates only parameters that declare a schema',
        code: route(
          `@UsePipes(StandardSchemaValidationPipe) create(@Body() dto: CreateDto) {}`,
        ),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        // @found NestJS 12 release notes, verified in parameter-decorator-options.util.ts
        name: 'FN: an options object with no pipe in it is not a pipe',
        code: route(`create(@Body({ pipes: [] }) dto: CreateDto) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a pipes list holding only a hole lists no pipe',
        code: route(`create(@Body({ pipes: [,] }) dto: CreateDto) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a string key named like an option is a key, and the options follow it',
        code: route(`find(@Query('schema', { schema }) filter: Filter) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'schemaWithoutPipe' }],
      },
      {
        name: 'a string-literal schema key is the same option',
        code: route(
          `create(@Body({ 'schema': createUserSchema }) body: any) {}`,
        ),
        options: NO_SCAN,
        errors: [{ messageId: 'schemaWithoutPipe' }],
      },
    ]),
  },
);

/**
 * One named value is not an object of them. Measured on 79 NestJS
 * repositories: `@Param('id') id` and `@Query('page') page = 1` were 105 of
 * this rule's 489 reports, and the advice on each was to add a pipe that does
 * nothing for a primitive.
 */
ruleTester.run(
  'no-missing-validation-pipe (keyed scalars)',
  noMissingValidationPipe,
  {
    valid: nest([
      {
        // @found real-source (brocoders/nestjs-boilerplate, files.controller)
        name: 'FP: an unannotated path parameter is a URL segment, always a string',
        code: route(`download(@Param('path') path) {}`),
        options: NO_SCAN,
      },
      {
        name: 'a path parameter is a string whatever it is annotated as',
        code: route(`find(@Param('id') id: UserId) {}`),
        options: NO_SCAN,
      },
      {
        // @found real-source (novu, notification.controller)
        name: 'FP: an unannotated query value with a default is as validated as a string one',
        code: route(`graph(@Query('days') days = 32) {}`),
        options: NO_SCAN,
      },
      {
        // @found real-source (nestjs/nest, sample/03-microservices)
        name: 'FP: an unannotated keyed query value is as validated as a string one',
        code: route(`call(@Query('command') cmd) {}`),
        options: NO_SCAN,
      },
      {
        // @found real-source (bookorbit, book-metadata-fetch.controller)
        name: 'FP: a parsed, default-valued query value is a number',
        code: route(
          `list(@Query('page', new ParseIntPipe({ optional: true })) page = 1) {}`,
        ),
        options: NO_SCAN,
      },
      {
        name: 'requireExplicitPipe has no pipe to demand for a path parameter',
        code: route(`find(@Param('id') id) {}`),
        options: [{ assumeGlobalPipes: true, requireExplicitPipe: true }],
      },
    ]),
    invalid: nest([
      {
        name: 'a whole query object with no annotation is still unvalidated',
        code: route(`findAll(@Query() query) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a whole params object with no annotation is still unvalidated',
        code: route(`update(@Param() params) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a keyed body field is whatever JSON the client sent',
        code: route(`login(@Body('code') code) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a keyed query value annotated as an object shape is still unvalidated',
        code: route(
          `find(@Query('projection') projection: { [field: string]: boolean }) {}`,
        ),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a keyed query value annotated as a DTO is still unvalidated',
        code: route(`find(@Query('filter') filter: FilterDto) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a schema on a path parameter is still a constraint nothing applies',
        code: route(`find(@Param('id', { schema }) id) {}`),
        options: NO_SCAN,
        errors: [{ messageId: 'schemaWithoutPipe' }],
      },
    ]),
  },
);

/**
 * A project helper around `UsePipes(new ValidationPipe())`, followed to where
 * it is written. Ever Gauzy (packages/core/src/lib/shared/pipes/
 * use-validation.pipe.ts) applies one through an `export *` barrel on 1,386
 * route parameters, and each was reported as unvalidated.
 */
describe('a decorator that wraps ValidationPipe', () => {
  const root = mkdtempSync(join(tmpdir(), 'nest-validation-wrapper-'));
  const write = (name: string, text: string): string => {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    return file;
  };
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  write(
    'shared/pipes/use-validation.pipe.ts',
    `import { UsePipes, ValidationPipe, ValidationPipeOptions } from '@nestjs/common';
export function UseValidationPipe(options?: Partial<ValidationPipeOptions>) {
  return UsePipes(new ValidationPipe(options ?? {}));
}`,
  );
  write(
    'shared/pipes/compose.ts',
    `import { applyDecorators, ParseIntPipe, UsePipes, ValidationPipe } from '@nestjs/common';
const pipe = UsePipes(ValidationPipe);
export const ParseThenValidate = UsePipes(ParseIntPipe, new ValidationPipe());
export const Validated = () => applyDecorators(ApiOk(), pipe);
export const UseValidation = UsePipes(new ValidationPipe());
export const Loop: any = applyDecorators(Loop);`,
  );
  write(
    'shared/pipes/not-validation.ts',
    `import { UsePipes, ParseIntPipe, ValidationPipe } from '@nestjs/common';
export function UseParse() { return UsePipes(ParseIntPipe); }
export function Sometimes(on: boolean) {
  if (on) return UsePipes(new ValidationPipe());
  return UsePipes(ParseIntPipe);
}
import { ValidationPipe as Other } from 'some-other-lib';
export function Foreign() { return UsePipes(new Other()); }
export const notAFunction = 1;`,
  );
  write(
    'shared/pipes/index.ts',
    `export * from './use-validation.pipe';
export * from './compose';
export * from './not-validation';`,
  );
  const controller = (decorator: string, imports: string): string => `
${imports}
@Controller('users')
class UsersController {
  ${decorator}
  @Post()
  create(@Body() payload: any) {}
}`;
  const at = join(root, 'users/users.controller.ts');
  const fromBarrel = (names: string) =>
    `import { ${names} } from '../shared/pipes';`;

  ruleTester.run(
    'no-missing-validation-pipe (wrapped pipe)',
    noMissingValidationPipe,
    {
      valid: nest([
        {
          name: 'a helper imported through an export * barrel',
          filename: at,
          code: controller(
            '@UseValidationPipe({ whitelist: true })',
            fromBarrel('UseValidationPipe'),
          ),
        },
        {
          name: 'a helper on the controller class',
          filename: at,
          code: `${fromBarrel('UseValidationPipe')}
@UseValidationPipe()
@Controller('users')
class UsersController {
  @Post()
  create(@Body() payload: any) {}
}`,
        },
        {
          name: 'applyDecorators composing the pipe through a binding',
          filename: at,
          code: controller('@Validated()', fromBarrel('Validated')),
        },
        {
          name: 'a decorator value, applied without a call',
          filename: at,
          code: controller('@UseValidation', fromBarrel('UseValidation')),
        },
        {
          name: 'ValidationPipe as one of several pipes in the list',
          filename: at,
          code: controller(
            '@ParseThenValidate',
            fromBarrel('ParseThenValidate'),
          ),
        },
        {
          name: 'a helper written in the same file',
          filename: at,
          code: controller(
            '@Check()',
            `import { UsePipes, ValidationPipe } from '@nestjs/common';
const Check = () => UsePipes(new ValidationPipe());`,
          ),
        },
      ]),
      invalid: nest([
        {
          name: 'a parameter named ValidationPipe is whatever the caller passes',
          filename: at,
          code: controller(
            '@Check(ParseIntPipe)',
            `import { ParseIntPipe, UsePipes } from '@nestjs/common';
const Check = (ValidationPipe) => UsePipes(new ValidationPipe());`,
          ),
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'a helper that installs a different pipe',
          filename: at,
          code: controller('@UseParse()', fromBarrel('UseParse')),
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'a helper that validates on only one of its paths',
          filename: at,
          code: controller('@Sometimes(flag)', fromBarrel('Sometimes')),
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'a ValidationPipe from another package is not the NestJS one',
          filename: at,
          code: controller('@Foreign()', fromBarrel('Foreign')),
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'a composition that refers to itself',
          filename: at,
          code: controller('@Loop', fromBarrel('Loop')),
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'a binding that is no decorator factory',
          filename: at,
          code: controller('@notAFunction()', fromBarrel('notAFunction')),
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'a helper this cannot reach is not assumed to validate',
          filename: at,
          code: controller(
            '@UseValidationPipe()',
            `import { UseValidationPipe } from '@app/shared';`,
          ),
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'a member-expression decorator is not followed',
          filename: at,
          code: controller(
            '@pipes.UseValidationPipe()',
            `import * as pipes from '../shared/pipes';`,
          ),
          errors: [{ messageId: 'missingValidation' }],
        },
      ]),
    },
  );
});

describe('a Zod validation pipe counts as validation', () => {
  const ctl = (imports: string, body: string): string => `
${imports}
${body}`;
  const zodImport = `import { ZodValidationPipe } from 'nestjs-zod';`;
  const route = (decorator: string, param = '@Body() dto: any'): string => `
@Controller('users')
class UsersController {
  ${decorator}
  @Post()
  create(${param}) {}
}`;

  ruleTester.run('no-missing-validation-pipe (zod)', noMissingValidationPipe, {
    valid: nest([
      {
        name: '@UsePipes(new ZodValidationPipe(schema)) on the handler',
        code: ctl(zodImport, route('@UsePipes(new ZodValidationPipe(schema))')),
      },
      {
        name: '@UsePipes(ZodValidationPipe) on the controller class',
        code: ctl(
          zodImport,
          `@UsePipes(ZodValidationPipe)
@Controller('users')
class UsersController {
  @Post()
  create(@Body() dto: any) {}
}`,
        ),
      },
      {
        name: 'a Zod pipe imported under an alias',
        code: ctl(
          `import { ZodValidationPipe as ZPipe } from 'nestjs-zod';`,
          route('@UsePipes(new ZPipe(schema))'),
        ),
      },
      {
        name: 'a pipe from @anatine/zod-nestjs',
        code: ctl(
          `import { ZodValidationPipe } from '@anatine/zod-nestjs';`,
          route('@UsePipes(new ZodValidationPipe(schema))'),
        ),
      },
      {
        name: 'any pipe exported by nestjs-zod, whatever it is called',
        code: ctl(
          `import { ZodSerializerPipe } from 'nestjs-zod';`,
          route('@UsePipes(new ZodSerializerPipe())'),
        ),
      },
      {
        name: 'a pipe instance held in a local const',
        code: ctl(
          `${zodImport}\nconst pipe = new ZodValidationPipe(schema);`,
          route('@UsePipes(pipe)'),
        ),
      },
      {
        name: 'a Zod pipe next to a transform-only pipe',
        code: ctl(
          `${zodImport}\nimport { ParseIntPipe } from '@nestjs/common';`,
          route('@UsePipes(ParseIntPipe, new ZodValidationPipe(schema))'),
        ),
      },
      {
        name: '@Body(new ZodValidationPipe(schema))',
        code: ctl(
          zodImport,
          route('', '@Body(new ZodValidationPipe(schema)) dto: any'),
        ),
      },
      {
        name: 'a Zod pipe composed through applyDecorators',
        code: ctl(
          `${zodImport}\nimport { applyDecorators, UsePipes } from '@nestjs/common';\nconst Validated = () => applyDecorators(UsePipes(new ZodValidationPipe(schema)));`,
          route('@Validated()'),
        ),
      },
      {
        name: 'a helper returning UsePipes(new ZodValidationPipe())',
        code: ctl(
          `${zodImport}\nimport { UsePipes } from '@nestjs/common';\nfunction UseZod(s: unknown) { return UsePipes(new ZodValidationPipe(s)); }`,
          route('@UseZod(schema)'),
        ),
      },
      {
        name: 'nestjs-zod pipe registered globally through APP_PIPE, DTO from createZodDto',
        code: ctl(
          `${zodImport}\nimport { createZodDto } from 'nestjs-zod';\nimport { APP_PIPE } from '@nestjs/core';\nconst providers = [{ provide: APP_PIPE, useClass: ZodValidationPipe }];\nclass CreateUserDto extends createZodDto(schema) {}`,
          route('', '@Body() dto: CreateUserDto'),
        ),
      },
      {
        name: 'app.useGlobalPipes(new ZodValidationPipe()) with a createZodDto DTO',
        code: ctl(
          `${zodImport}\nimport { createZodDto } from 'nestjs-zod';\napp.useGlobalPipes(new ZodValidationPipe());\nclass CreateUserDto extends createZodDto(schema) {}`,
          route('', '@Body() dto: CreateUserDto'),
        ),
      },
    ]),
    invalid: nest([
      {
        name: 'no pipe at all',
        code: route(''),
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a non-validation pipe alone',
        code: ctl(
          `import { ParseIntPipe } from '@nestjs/common';`,
          route('@UsePipes(ParseIntPipe)'),
        ),
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a ZodValidationPipe name with no import is not trusted',
        code: route('@UsePipes(new ZodValidationPipe(schema))'),
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a ZodValidationPipe imported from an unrelated package',
        code: ctl(
          `import { ZodValidationPipe } from 'some-other-lib';`,
          route('@UsePipes(new ZodValidationPipe(schema))'),
        ),
        errors: [{ messageId: 'missingValidation' }],
      },
      {
        name: 'a non-pipe export of nestjs-zod',
        code: ctl(
          `import { createZodDto } from 'nestjs-zod';`,
          route('@UsePipes(createZodDto)'),
        ),
        errors: [{ messageId: 'missingValidation' }],
      },
    ]),
  });
});

describe('a Zod pipe stays a validation pipe only', () => {
  const route = (decorator: string, param: string): string => `
@Controller('users')
class UsersController {
  ${decorator}
  @Post()
  create(${param}) {}
}`;

  ruleTester.run(
    'no-missing-validation-pipe (zod boundaries)',
    noMissingValidationPipe,
    {
      valid: nest([]),
      invalid: nest([
        {
          name: 'a foreign-module pipe named like the schema pipe does not enforce a schema option',
          code: `import { StandardSchemaValidationPipe } from 'some-other-lib';\n${route('@UsePipes(new StandardSchemaValidationPipe())', '@Body({ schema }) dto: any')}`,
          errors: [{ messageId: 'schemaWithoutPipe' }],
        },
        {
          name: 'a nested member of the nestjs-zod namespace is not a pipe export',
          code: `import * as z from 'nestjs-zod';\n${route('@UsePipes(new z.nested.ZodValidationPipe(s))', '@Body() dto: any')}`,
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'the nestjs-zod namespace itself is not a pipe',
          code: `import * as z from 'nestjs-zod';\n${route('@UsePipes(z)', '@Body() dto: any')}`,
          errors: [{ messageId: 'missingValidation' }],
        },
      ]),
    },
  );
});

/**
 * nest v12.5.0: a ValidationPipe with no `expectedType` validates nothing on a
 * build that emits no `design:paramtypes`. The registration is reported when
 * the scan reads `no`, and only then (intent
 * nestjs-nest-v12.5.0-validation-pipe-without-metadata, R2 and R3).
 */
describe('a global ValidationPipe on a build without decorator metadata', () => {
  const project = (tsconfig: string | null): string => {
    const root = mkdtempSync(join(tmpdir(), 'nest-validation-metadata-'));
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({
        name: 'fixture',
        scripts: { build: 'nest build' },
        dependencies: { '@nestjs/core': '^11.0.0' },
      }),
    );
    if (tsconfig !== null) writeFileSync(join(root, 'tsconfig.json'), tsconfig);
    mkdirSync(join(root, 'src'));
    return join(root, 'src/main.ts');
  };
  const off = project(
    '{ "compilerOptions": { "experimentalDecorators": true } }',
  );
  const on = project(
    '{ "compilerOptions": { "emitDecoratorMetadata": true } }',
  );
  const unknown = project('{ "extends": "@tsconfig/node20/tsconfig.json" }');
  afterAll(() =>
    [off, on, unknown].forEach((f) =>
      rmSync(dirname(dirname(f)), { recursive: true, force: true }),
    ),
  );

  const bootstrap = (pipe: string): string => `
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import * as common from '@nestjs/common';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(${pipe});
}`;

  ruleTester.run(
    'no-missing-validation-pipe (decorator metadata)',
    noMissingValidationPipe,
    {
      valid: [
        {
          name: 'metadata on',
          filename: on,
          code: bootstrap('new ValidationPipe()'),
        },
        {
          name: 'metadata unknown: abstain',
          filename: unknown,
          code: bootstrap('new ValidationPipe()'),
        },
        {
          name: 'a same-named pipe from elsewhere',
          filename: off,
          code: `import { ValidationPipe } from './my-pipe';
app.useGlobalPipes(new ValidationPipe());`,
        },
        {
          name: 'another @nestjs/common pipe',
          filename: off,
          code: `import { ParseIntPipe } from '@nestjs/common';
app.useGlobalPipes(new ParseIntPipe());`,
        },
        {
          name: 'not a useGlobalPipes argument',
          filename: off,
          code: `import { ValidationPipe } from '@nestjs/common';
const pipe = new ValidationPipe();`,
        },
        {
          name: 'a bare useGlobalPipes call and a pipe instance passed by reference',
          filename: off,
          code: `import { ValidationPipe } from '@nestjs/common';
useGlobalPipes(new ValidationPipe());
app.useGlobalPipes(pipe);`,
        },
        {
          name: 'assumeDecoratorMetadata silences it',
          filename: off,
          code: bootstrap('new ValidationPipe()'),
          options: [{ assumeDecoratorMetadata: true }],
        },
      ],
      invalid: [
        {
          name: 'metadata off',
          filename: off,
          code: bootstrap('new ValidationPipe({ whitelist: true })'),
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
        {
          name: 'a computed useGlobalPipes key',
          filename: off,
          code: `import { ValidationPipe } from '@nestjs/common';
app['useGlobalPipes'](new ValidationPipe());`,
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
        {
          name: 'an expectedType on the global pipe is not a fix',
          filename: off,
          code: bootstrap('new ValidationPipe({ expectedType: Dto })'),
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
        {
          name: 'namespace import, one report per pipe',
          filename: off,
          code: bootstrap('new common.ValidationPipe(), new ValidationPipe()'),
          errors: [
            { messageId: 'validationPipeWithoutMetadata' },
            { messageId: 'validationPipeWithoutMetadata' },
          ],
        },
      ],
    },
  );

  const provider = (value: string): string => `
import { Module, ValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
@Module({ providers: [{ provide: APP_PIPE, ${value} }] })
export class AppModule {}`;

  ruleTester.run(
    'no-missing-validation-pipe (APP_PIPE without decorator metadata)',
    noMissingValidationPipe,
    {
      valid: [
        {
          name: 'APP_PIPE, metadata on',
          filename: on,
          code: provider('useClass: ValidationPipe'),
        },
        {
          name: 'APP_PIPE, metadata unknown: abstain',
          filename: unknown,
          code: provider('useClass: ValidationPipe'),
        },
        {
          name: 'APP_PIPE, assumeDecoratorMetadata silences it',
          filename: off,
          code: provider('useClass: ValidationPipe'),
          options: [{ assumeDecoratorMetadata: true }],
        },
        {
          name: 'APP_PIPE with another pipe',
          filename: off,
          code: `import { ParseIntPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
const p = { provide: APP_PIPE, useClass: ParseIntPipe, useValue: new ParseIntPipe() };`,
        },
        {
          name: 'APP_PIPE with a factory is not followed',
          filename: off,
          code: provider('useFactory: () => new ValidationPipe()'),
        },
        {
          name: 'a same-named APP_PIPE from elsewhere, and APP_GUARD',
          filename: off,
          code: `import { ValidationPipe } from '@nestjs/common';
import { APP_PIPE } from './tokens';
import { APP_GUARD } from '@nestjs/core';
const a = { provide: APP_PIPE, useClass: ValidationPipe };
const b = { provide: APP_GUARD, useClass: ValidationPipe };`,
        },
        {
          name: 'a dynamic key, a spread, an empty object',
          filename: off,
          code: `import { ValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
const a = { [k]: APP_PIPE, useClass: ValidationPipe };
const b = { ...x, provide: APP_PIPE };
const c = {};`,
        },
      ],
      invalid: [
        {
          name: 'APP_PIPE under quoted and computed keys',
          filename: off,
          code: `import { ValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
const a = { ['provide']: APP_PIPE, 'useClass': ValidationPipe };`,
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
        {
          name: 'APP_PIPE useClass, metadata off',
          filename: off,
          code: provider('useClass: ValidationPipe'),
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
        {
          name: 'APP_PIPE useValue, metadata off',
          filename: off,
          code: provider('useValue: new ValidationPipe({ whitelist: true })'),
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
      ],
    },
  );

  // R4: a parameter's own pipe with `expectedType` validates whatever the
  // build emits; without it, the pipe is as blind as the global one.
  const handler = (pipe: string): string => `
import { Body, Controller, Post, ValidationPipe } from '@nestjs/common';
@Controller('users')
export class UsersController {
  @Post()
  create(@Body(${pipe}) dto: CreateUserDto) {}
}`;

  ruleTester.run(
    'no-missing-validation-pipe (parameter pipe without decorator metadata)',
    noMissingValidationPipe,
    {
      valid: [
        {
          name: 'expectedType on the parameter, metadata off',
          filename: off,
          code: handler('new ValidationPipe({ expectedType: CreateUserDto })'),
        },
        {
          name: 'a quoted expectedType key',
          filename: off,
          code: handler(
            "new ValidationPipe({ whitelist: true, 'expectedType': CreateUserDto })",
          ),
        },
        {
          name: 'options the rule cannot read: abstain',
          filename: off,
          code: handler(
            'new ValidationPipe(options), new ValidationPipe({ ...options }), new ValidationPipe({ [key]: X })',
          ),
        },
        {
          name: 'parameter pipe, metadata on',
          filename: on,
          code: handler('new ValidationPipe()'),
        },
        {
          name: 'parameter pipe, metadata unknown: abstain',
          filename: unknown,
          code: handler('new ValidationPipe()'),
        },
        {
          name: 'parameter pipe, assumeDecoratorMetadata silences it',
          filename: off,
          code: handler('new ValidationPipe()'),
          options: [{ assumeDecoratorMetadata: true }],
        },
        {
          name: "the project's own pipe on the parameter",
          filename: off,
          code: handler('UserByIdPipe, new UserByIdPipe()'),
        },
      ],
      invalid: [
        {
          name: 'parameter ValidationPipe without expectedType, metadata off',
          filename: off,
          code: handler('new ValidationPipe({ whitelist: true })'),
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
        {
          name: 'parameter ValidationPipe class and a bare instance',
          filename: off,
          code: handler('ValidationPipe, new ValidationPipe()'),
          errors: [
            { messageId: 'validationPipeWithoutMetadata' },
            { messageId: 'validationPipeWithoutMetadata' },
          ],
        },
        {
          name: 'a keyed body field with its own ValidationPipe',
          filename: off,
          code: handler("'user', new ValidationPipe()"),
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
      ],
    },
  );

  // R4, route scope: `@UsePipes(...)` on the handler or the controller is the
  // same pipe with the same blindness; `expectedType` there is the author's
  // explicit metatype and is accepted.
  const usePipes = (onClass: string, onMethod: string): string => `
import { Body, Controller, Post, UsePipes, ValidationPipe } from '@nestjs/common';
@Controller('users')
${onClass}
export class UsersController {
  @Post()
  ${onMethod}
  create(@Body() dto: CreateUserDto) {}
}`;

  ruleTester.run(
    'no-missing-validation-pipe (UsePipes without decorator metadata)',
    noMissingValidationPipe,
    {
      valid: [
        {
          name: 'UsePipes with expectedType, metadata off',
          filename: off,
          code: usePipes(
            '',
            '@UsePipes(new ValidationPipe({ expectedType: CreateUserDto }))',
          ),
        },
        {
          name: 'UsePipes options the rule cannot read: abstain',
          filename: off,
          code: usePipes('', '@UsePipes(new ValidationPipe(options))'),
        },
        {
          name: 'UsePipes, metadata on',
          filename: on,
          code: usePipes('@UsePipes(ValidationPipe)', ''),
        },
        {
          name: 'UsePipes, metadata unknown: abstain',
          filename: unknown,
          code: usePipes('', '@UsePipes(new ValidationPipe())'),
        },
        {
          name: 'UsePipes, assumeDecoratorMetadata silences it',
          filename: off,
          code: usePipes('', '@UsePipes(new ValidationPipe())'),
          options: [{ assumeDecoratorMetadata: true }],
        },
        {
          name: 'a UsePipes that is not the @nestjs/common export',
          filename: off,
          code: `
import { UsePipes } from './pipes';
import { ValidationPipe } from '@nestjs/common';
class C { @UsePipes(new ValidationPipe()) m() {} }`,
        },
      ],
      invalid: [
        {
          // Only the existing report: the project's own pipe is not blind.
          name: "UsePipes with the project's own pipe",
          filename: off,
          code: usePipes('', '@UsePipes(UserPipe, new UserPipe())'),
          errors: [{ messageId: 'missingValidation' }],
        },
        {
          name: 'UsePipes on the handler without expectedType, metadata off',
          filename: off,
          code: usePipes(
            '',
            '@UsePipes(new ValidationPipe({ whitelist: true }))',
          ),
          errors: [{ messageId: 'validationPipeWithoutMetadata' }],
        },
        {
          name: 'UsePipes on the controller, class and instance',
          filename: off,
          code: usePipes('@UsePipes(ValidationPipe, new ValidationPipe())', ''),
          errors: [
            { messageId: 'validationPipeWithoutMetadata' },
            { messageId: 'validationPipeWithoutMetadata' },
          ],
        },
      ],
    },
  );
});
