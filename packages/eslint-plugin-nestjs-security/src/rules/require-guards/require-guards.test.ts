import { RuleTester } from '@typescript-eslint/rule-tester';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { requireGuards } from './index';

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

ruleTester.run('require-guards', requireGuards, {
  valid: nest([
    // amplication/.../auth.controller.ts — an auth entry point is qualified by
    // its provider (`auth0Login`) or its transport (`githubCallback`), and
    // exact-name matching reported every one of them.
    `
      @Controller('/')
      class AuthController {
        @Get(AUTH_LOGIN_PATH)
        auth0Login(@Req() request) {}
      }
    `,
    `
      @Controller('/')
      class AuthController {
        @Get(CALLBACK_PATH)
        githubCallback(@Req() request) {}
      }
    `,
    // …including the verb-suffixed twin that distinguishes two handlers on one
    // path. `post` says nothing about the route; `callback` does.
    `
      @Controller('/')
      class AuthController {
        @Post(CALLBACK_PATH)
        auth0CallbackPost(@Req() request) {}
      }
    `,
    // brocoders-bp/src/auth/auth.controller.ts:78 — the path splits into two
    // segments and the term is the hyphenated one. The handler name here
    // carries none of it, so the path join is the only thing that can clear it.
    `
      @Controller('auth')
      class AuthController {
        @Post('reset/password')
        handle(@Body() dto) {}
      }
    `,
    // …and the same shape via the handler name.
    `
      @Controller('auth')
      class AuthController {
        @Post('reset/password')
        resetPassword(@Body() dto) {}
      }
    `,
    // truthy/src/app.controller.ts and nestjs-starter-rest-api: the same
    // scaffold spelled with an empty string, which means what the bare form
    // means.
    `
      @Controller('')
      class AppController {
        @Get('')
        index() {}
      }
    `,
    // squareboat-nestjs-boilerplate/.../auth.controller.ts:68 and
    // truthy/.../auth.controller.ts:101 — recovery and activation are entry
    // points, and the corpus spells recovery in four different word orders.
    `
      @Controller('auth')
      class AuthController {
        @Post('request-password-reset')
        requestPasswordReset(@Body() dto) {}
      }
    `,
    `
      @Controller('auth')
      class AuthController {
        @Post('recovery')
        passwordReset(@Body() dto) {}
      }
    `,
    `
      @Controller('auth')
      class AuthController {
        @Get('/auth/activate-account')
        activateAccount(@Query() q) {}
      }
    `,
    // ghostfolio/apps/api/src/app/endpoints/sitemap/sitemap.controller.ts:32 —
    // a crawler fetches sitemap.xml unauthenticated by definition.
    `
      @Controller('sitemap.xml')
      class SitemapController {
        @Get()
        getSitemapXml(@Res() response) {}
      }
    `,
    // teable/apps/nestjs-backend/test/utils/init-app.ts — a test helper, which
    // is not named .spec.ts and was being linted as production code.
    {
      name: 'a controller with no privileged route to guard',
      code: `
        @Controller('users')
        class UsersController {
          @Get('all')
          findAll() {}
        }
      `,
      filename: 'test/utils/init-app.ts',
    },
    // The `nest new` scaffold, kept and never guarded: `GET /` with no path on
    // either decorator and nothing to identify a resource.
    `
      @Controller()
      class AppController {
        @Get()
        getHello(): string { return this.appService.getHello(); }
      }
    `,
    // amplication/.../subscription.controller.ts:20 — a webhook that
    // authenticates by comparing a shared secret. There is no guard because
    // there is no NestJS-side identity to establish.
    `
      @Controller('subscriptions')
      class SubscriptionController {
        @Post('updateStatus')
        async updateStatus(@Headers('stigg-webhooks-secret') secret, @Body() dto) {}
      }
    `,
    // amplication/.../user.controller.ts:19 — the same authentication, one step
    // further in: the credential arrives as a route parameter and the handler
    // checks it against config itself. Reported as unguarded while it
    // authenticates on its first statement.
    `
      @Controller('user')
      class UserController {
        @Post(':token/announcement')
        async announce(@Param('token') token: string) {
          if (this.configService.get<string>('FEATURE_TOKEN') !== token) {
            this.logger.error('InvalidToken, process aborted');
            return false;
          }
          return this.userService.announce();
        }
      }
    `,
    // The same shape read straight from the environment.
    `
      @Controller('cron')
      class CronController {
        @Post('run')
        async run(@Query('key') key: string) {
          if (key !== process.env.CRON_SECRET) throw new UnauthorizedException();
          return this.jobs.run();
        }
      }
    `,
    `
      @Controller('hooks')
      class HooksController {
        @Post('github')
        async onPush(@Headers('x-hub-signature-256') signature, @Body() body) {}
      }
    `,
    // nest-hackathon-starter: a liveness probe on the root controller. There is
    // no path segment to match and the handler is `healthCheck`, so exact-name
    // matching missed it and a void-returning probe was reported at CRITICAL.
    `
      @Controller('')
      class AppController {
        @Get()
        healthCheck(): void {}
      }
    `,
    // The same probe under every spelling teams actually use.
    `
      @Controller()
      class AppController {
        @Get()
        getHealth() {}
      }
    `,
    `
      @Controller()
      class AppController {
        @Get()
        livenessProbe() {}
      }
    `,

    // ========== VALID: Controller with class-level guards ==========
    {
      code: `
        @Controller('users')
        @UseGuards(AuthGuard)
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
    },
    // ========== VALID: Controller with method-level guards ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          @UseGuards(AuthGuard)
          findAll() {}
        }
      `,
    },
    // ========== VALID: Public endpoint (with @Public decorator) ==========
    {
      code: `
        @Controller('auth')
        class AuthController {
          @Post('login')
          @Public()
          login() {}
        }
      `,
    },
    // ========== VALID: Non-controller class ==========
    {
      code: `
        class UsersService {
          findAll() {}
        }
      `,
    },
    // ========== VALID: Method without HTTP decorator ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          private helper() {}
        }
      `,
    },
    // ========== VALID: SkipAuth decorator ==========
    {
      code: `
        @Controller('health')
        class HealthController {
          @Get()
          @SkipAuth()
          check() {}
        }
      `,
    },
    // ========== VALID: Test file ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
      filename: 'users.controller.spec.ts',
    },
    // ========== VALID: assumeGlobalGuards option ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
      options: [{ assumeGlobalGuards: true }],
    },
    // ========== VALID: project auth decorator on the method ==========
    // Measured on real repos: immich uses @Authenticated({ permission }),
    // awesome-nest-boilerplate uses @Auth([RoleType.USER]). Treating only
    // @UseGuards as protection reported every one of those guarded routes.
    {
      code: `
        @Controller('admin/auth')
        class AuthAdminController {
          @Post('unlink-all')
          @Authenticated({ permission: Permission.AdminAuthUnlinkAll })
          unlinkAll() {}
        }
      `,
    },
    // ========== VALID: project auth decorator on the class ==========
    {
      code: `
        @Controller('users')
        @Auth([RoleType.USER])
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
    },
    // ========== VALID: custom name via authDecorators ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          @NeedsSession()
          findAll() {}
        }
      `,
      options: [{ authDecorators: ['NeedsSession'] }],
    },
    // ========== VALID: authentication entry points are public by design ==========
    // Requiring a guard on POST /auth/login is incoherent — nobody can log in
    // if logging in requires being logged in. Brute-force exposure on these is
    // covered by require-throttler, which targets the same set.
    {
      code: `
        @Controller('auth')
        class AuthController {
          @Post('login')
          login() {}
          @Post('register')
          register() {}
          @Post('refresh')
          refresh() {}
        }
      `,
    },
    // ========== VALID: the controller prefix can carry the public segment =====
    {
      code: `
        @Controller('webhooks')
        class WebhooksController {
          @Post('stripe')
          stripe() {}
        }
      `,
    },
    // ========== VALID: object form with a nested path and a non-path key =====
    {
      code: `
        @Controller({ version: '1', path: 'auth/login' })
        class AuthController {
          @Post()
          handler() {}
        }
      `,
    },
    // ========== VALID: object form with computed / non-literal members =======
    {
      code: `
        @Controller({ [key]: 'x', path: 404, version: '1' })
        @UseGuards(AuthGuard)
        class ThingController {
          @Get()
          handler() {}
        }
      `,
    },
    // ========== VALID: @Controller({ path }) options form (versioned APIs) ====
    {
      code: `
        @Controller({ path: 'auth', version: '1' })
        class AuthController {
          @Post('login')
          login() {}
        }
      `,
    },
    // ========== VALID: @nestjs/terminus health probe ==========
    {
      code: `
        @Controller('health')
        class HealthCheckerController {
          @Get()
          @HealthCheck()
          check() {}
        }
      `,
    },
    // ========== VALID: handler name alone can mark it public ==========
    {
      code: `
        @Controller('account')
        class AccountController {
          @Post()
          login() {}
        }
      `,
    },
    // ========== VALID: class-level @Public exempts every route ==========
    {
      code: `
        @Controller('health')
        @Public()
        class HealthController {
          @Get()
          check() {}
        }
      `,
    },
    // ========== VALID: guards inherited from a base class in the same file ==========
    {
      code: `
        @UseGuards(AuthGuard)
        abstract class BaseController {}

        @Controller('users')
        class UsersController extends BaseController {
          @Get()
          findAll() {}
        }
      `,
    },
    // ========== VALID: passport mixin factory names the guard ==========
    {
      code: `
        @Controller('users')
        @UseGuards(AuthGuard('jwt'))
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
    },
    // ========== VALID: requiredGuards satisfied ==========
    {
      code: `
        @Controller('admin')
        @UseGuards(AdminGuard)
        class AdminController {
          @Get()
          findAll() {}
        }
      `,
      options: [{ requiredGuards: ['AdminGuard'] }],
    },
    // ========== VALID: AllowAnonymous decorator ==========
    {
      code: `
        @Controller('public')
        class PublicController {
          @Get()
          @AllowAnonymous()
          getPublic() {}
        }
      `,
    },
  ]),
  invalid: nest([
    // The configured-secret exemption is bounded on both sides. Comparing
    // already-trusted data is authorization, not authentication — it says
    // nothing about whether the caller proved who they are.
    {
      name: 'a role checked by hand inside the handler instead of by a guard',
      code: `
        @Controller('admin')
        class AdminController {
          @Get('users')
          list(@Req() req) {
            if (req.user.role !== 'admin') throw new ForbiddenException();
            return this.users.findAll();
          }
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // Only a *secret source* clears a route. Comparing against an ordinary
    // call, a bare function named `get`, or a `.get()` whose receiver is not a
    // config object leaves all three of these reported.
    {
      code: `
        @Controller('admin')
        class AdminController {
          @Get('a')
          a(@Query('x') x) { if (this.compute(x) !== 'y') throw new Error(); return 1; }
          @Get('b')
          b(@Query('x') x) { if (get(x) !== 'y') throw new Error(); return 1; }
          @Get('c')
          c(@Query('x') x) { if (this.get('K') !== x) throw new Error(); return 1; }
        }
      `,
      errors: [
        { messageId: 'missingGuards' },
        { messageId: 'missingGuards' },
        { messageId: 'missingGuards' },
      ],
    },
    // An environment check is not an authentication check. The name is the
    // only thing separating the two, so without it any handler could switch
    // this rule off by inspecting NODE_ENV.
    {
      code: `
        @Controller('admin')
        class AdminController {
          @Get('users')
          list() {
            if (process.env.NODE_ENV !== 'production') return this.users.findDebug();
            return this.users.findAll();
          }
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // Same for a config key that names no credential.
    {
      code: `
        @Controller('admin')
        class AdminController {
          @Get('users')
          list() {
            if (this.configService.get('FEATURE_FLAG') === 'on') return this.users.findAll();
            return [];
          }
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // A comparison inside a callback is data processing, not authentication.
    // The walker has to stop at function boundaries or `.filter()` clears the
    // handler.
    {
      code: `
        @Controller('items')
        class ItemsController {
          @Post('list')
          async list(@Query('key') key: string) {
            return this.db.findAll().filter((item) => item.secret !== process.env.FILTER_TOKEN);
          }
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // Reading config without comparing it is not an authentication check —
    // otherwise any handler that logs process.env.NODE_ENV would go quiet.
    {
      code: `
        @Controller('admin')
        class AdminController {
          @Get('users')
          list() {
            this.logger.debug(process.env.NODE_ENV);
            return this.users.findAll();
          }
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // Each narrowing above is bounded. A public term in the middle of a name
    // is a resource listing, not an entry point.
    {
      code: `
        @Controller('admin')
        class AdminController {
          @Get('audit')
          getLoginHistory(@Query() q) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // The scaffold exemption needs all of: no path either side, no parameter,
    // and GET. Any one of them missing puts the route back in scope.
    {
      code: `
        @Controller()
        class AppController {
          @Post()
          create(@Body() dto) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      code: `
        @Controller()
        class AppController {
          @Get()
          findAll(@Query() query) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      code: `
        @Controller('reports')
        class ReportsController {
          @Get()
          listReports() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // "password" alone is not recovery — this manages stored credentials and
    // is exactly the route that must be guarded.
    {
      code: `
        @Controller('admin')
        class AdminController {
          @Get('passwords')
          listPasswords(@Query() q) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // A non-empty path on an otherwise scaffold-shaped route.
    {
      code: `
        @Controller('')
        class AppController {
          @Get('users')
          index() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // A header parameter only clears the route when it carries a credential.
    {
      code: `
        @Controller('hooks')
        class HooksController {
          @Post('github')
          onPush(@Headers('content-type') type, @Body() body) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // A non-literal header name proves nothing about what is read.
    {
      code: `
        @Controller('hooks')
        class HooksController {
          @Post('github')
          onPush(@Headers(HEADER) value, @Body() body) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // A decorated parameter that is not @Headers at all.
    {
      code: `
        @Controller('hooks')
        class HooksController {
          @Post('github')
          onPush(@Body('signature') signature) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // awesome-nest-bp/src/modules/post/post.controller.ts:82 and :94 — three
    // siblings carry @Auth and these two do not. This is the finding the rule
    // exists for, and no narrowing above may swallow it.
    {
      code: `
        @Controller('posts')
        class PostController {
          @Get(':id')
          @Auth([])
          getPost(@Param('id') id) {}

          @Put(':id')
          updatePost(@Param('id') id, @Body() dto) {}

          @Delete(':id')
          deletePost(@Param('id') id) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }, { messageId: 'missingGuards' }],
    },
    // A health *token* inside a longer name is not a probe. `deleteHealthRecord`
    // is a destructive route that happens to mention health, and tokenising
    // must not exempt it.
    {
      code: `
        @Controller('records')
        class RecordsController {
          @Delete(':id')
          deleteHealthRecord(@Param('id') id: string) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // A write is never a probe, whatever it is called.
    {
      code: `
        @Controller()
        class AppController {
          @Post()
          healthCheck(@Body() dto: PayloadDto) {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },

    // ========== INVALID: Controller without guards ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // ========== INVALID: Multiple routes without guards ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          findAll() {}
          @Post()
          create() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }, { messageId: 'missingGuards' }],
    },
    // ========== INVALID: Test file with allowInTests: false ==========
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
      filename: 'users.controller.spec.ts',
      options: [{ allowInTests: false }],
      errors: [{ messageId: 'missingGuards' }],
    },

    // ---------------------------------------------------------------------
    // Regression locks. Each of these was silently accepted before the
    // shared-AST refactor; they must stay reported.
    // ---------------------------------------------------------------------

    // FN-1: namespace-imported decorators (`import * as common`).
    {
      code: `
        @common.Controller('users')
        class UsersController {
          @common.Get()
          findAll() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // FN-2: a class declared inside a handler must not disable later handlers.
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get('one')
          one() { class Helper {} return new Helper(); }
          @Get('two')
          two() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }, { messageId: 'missingGuards' }],
    },
    // FN-3: an underscore-prefixed name is still a route if it is decorated.
    {
      code: `
        @Controller('users')
        class UsersController {
          @Get('secret')
          _getSecret() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // FN-4: `@UseGuards()` naming no guard enforces nothing.
    {
      code: `
        @Controller('users')
        @UseGuards()
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
      errors: [{ messageId: 'emptyGuards' }],
    },
    // FN-4: the bare (uninvoked) form likewise names no guard.
    {
      code: `
        @Controller('users')
        @UseGuards
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
      errors: [{ messageId: 'emptyGuards' }],
    },
    // W4: `requiredGuards` was declared in the schema but never read.
    {
      code: `
        @Controller('users')
        @UseGuards(SomeRandomGuard)
        class UsersController {
          @Get()
          findAll() {}
        }
      `,
      options: [{ requiredGuards: ['AdminGuard'] }],
      errors: [{ messageId: 'missingRequiredGuard' }],
    },
    // A custom publicRoutes list replaces the default one, so `login` is no
    // longer exempt and an unlisted name is.
    {
      code: `
        @Controller('auth')
        class AuthController {
          @Post('login')
          login() {}
        }
      `,
      options: [{ publicRoutes: ['status'] }],
      errors: [{ messageId: 'missingGuards' }],
    },
    // Non-literal and non-string path arguments yield no segments to match.
    // They must not be mistaken for *no path*: the scaffold exemption tests
    // whether the decorator has an argument, not whether one could be read.
    {
      code: `
        @Controller(ADMIN_PREFIX)
        class AdminController {
          @Get(ROUTE)
          handler() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      code: `
        @Controller(42)
        class AdminController {
          @Get()
          handler() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // A private route that merely *contains* a public word is still private:
    // matching is per path segment, not substring.
    {
      code: `
        @Controller('admin')
        class AdminController {
          @Get('login-attempts')
          loginAttempts() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // Base class lives in another file: nothing to inherit, still report.
    {
      code: `
        @Controller('users')
        class UsersController extends ImportedBase {
          @Get()
          findAll() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // Cyclic `extends` must terminate rather than spin.
    {
      code: `
        @Controller('a')
        class A extends B {
          @Get()
          findAll() {}
        }
        class B extends A {}
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // Anonymous class expression: registers no name, still analysed.
    {
      code: `
        export default @Controller('u') class {
          @Get()
          findAll() {}
        };
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    // Computed member key has no static name.
    {
      code: `
        @Controller('u')
        class UsersController {
          @Get()
          [handlerName]() {}
        }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
  ]),
});

/**
 * The point of the change these accompany was the labels themselves, and
 * `{ messageId: 'missingGuards' }` asserts only a key lookup — it passes
 * whether the message says CWE-306 or CWE-284, 7.5 or 9.8. Revert the metadata
 * and every RuleTester case above still passes. These fail.
 */
describe('reported severity metadata', () => {
  it('reports missing authentication as CWE-306, not the CWE-284 pillar', () => {
    for (const id of ['missingGuards', 'emptyGuards'] as const) {
      expect(requireGuards.meta.messages[id]).toContain('CWE-306');
      expect(requireGuards.meta.messages[id]).toContain('7.5');
      expect(requireGuards.meta.messages[id]).not.toContain('CWE-284');
      expect(requireGuards.meta.messages[id]).not.toContain('9.8');
    }
  });

  it('reports a missing *required* guard as CWE-862 at a lower score', () => {
    // Other guards do run here, so the caller is authenticated and only the
    // one specific authorization check is absent — a different weakness, and
    // PR:L rather than PR:N.
    expect(requireGuards.meta.messages.missingRequiredGuard).toContain(
      'CWE-862',
    );
    expect(requireGuards.meta.messages.missingRequiredGuard).toContain('6.5');
  });

  it('agrees with the rule-level docs metadata', () => {
    expect(requireGuards.meta.docs.cwe).toBe('CWE-306');
    expect(requireGuards.meta.docs.cvss).toBe(7.5);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Mutation audit 2026-11-02: each case pins one claim a surviving mutant broke.
// Several older valid cases are public by design for more than one reason
// (`@Controller('health') @Public()`), so the exemption under test is
// re-asserted here on a route nothing else would clear.
// ─────────────────────────────────────────────────────────────────────────────
const ctl = (
  members: string,
  controller = `@Controller('billing')`,
): string => `
  ${controller}
  class BillingController {
    ${members}
  }
`;
ruleTester.run('require-guards (mutation audit)', requireGuards, {
  valid: nest([
    {
      name: 'a test file is skipped by default (allowInTests)',
      code: ctl(`@Get('invoices') list() {}`),
      filename: 'billing.controller.spec.ts',
    },
    {
      name: 'a class-level @Public() exempts a route nothing else would clear',
      code: ctl(
        `@Get('invoices') list() {}`,
        `@Public() @Controller('billing')`,
      ),
    },
    {
      name: 'a GET handler whose last name token is a probe term is a probe',
      code: ctl(`@Get('state') getStatus() {}`),
    },
    {
      name: 'a GET handler whose first name token is a probe term is a probe',
      code: ctl(`@Get('state') readyCheck() {}`),
    },
    {
      name: 'a provider-qualified sign-in is the sign-in entry point',
      code: ctl(`@Post('google') googleSignIn() {}`),
    },
    {
      name: 'a handler named exactly a configured public route is public',
      code: ctl(`@Post('x') healthCheck() {}`),
      options: [{ publicRoutes: ['healthcheck'] }],
    },
    {
      name: 'a configured public route written with slashes matches its path',
      code: ctl(`@Get('statements') list() {}`),
      options: [{ publicRoutes: ['/statements/'] }],
    },
    {
      name: 'adjacent path segments join to meet a hyphenated public route',
      code: ctl(`@Post('stripe') receive() {}`, `@Controller('webhooks')`),
      options: [{ publicRoutes: ['webhooks-stripe'] }],
    },
    {
      name: 'a hyphenated path segment spelling password recovery is public',
      code: ctl(
        `@Post('request-password-reset') handle() {}`,
        `@Controller('account')`,
      ),
    },
    {
      name: 'a public word in the path property of a versioned @Controller({…}) counts',
      code: ctl(
        `@Post() handle() {}`,
        `@Controller({ path: 'oauth', version: '1' })`,
      ),
    },
    {
      name: 'an x-apikey header is a credential header',
      code: ctl(`@Post('hook') receive(@Headers('x-apikey') key: string) {}`),
    },
    {
      name: 'an x-api-key header is a credential header',
      code: ctl(`@Post('hook') receive(@Headers('x-api-key') key: string) {}`),
    },
    {
      name: 'a credential header read through a pipe is still a credential header',
      code: ctl(
        `@Post('hook') receive(@Headers('x-api-key', TrimPipe) key: string) {}`,
      ),
    },
    {
      name: 'a config read with a default value is still a secret source',
      code: ctl(`
        @Post('hook') receive(@Query('token') token: string) {
          if (this.configService.get('WEBHOOK_SECRET', '') !== token) throw new Error();
        }
      `),
    },
    {
      // @found mutation testing
      name: 'FP: configService.getOrThrow(secret) is the same secret source',
      code: ctl(`
        @Post('hook') receive(@Query('token') token: string) {
          if (this.configService.getOrThrow('WEBHOOK_SECRET') !== token) throw new Error();
        }
      `),
    },
    {
      name: 'a required guard listed beside another guard is satisfied',
      code: ctl(
        `@Get('invoices') list() {}`,
        `@Controller('billing') @UseGuards(AuthGuard, AdminGuard)`,
      ),
      options: [{ requiredGuards: ['AdminGuard'] }],
    },
    {
      // @found mutation testing
      name: 'FP: spread guards are not an empty @UseGuards()',
      code: ctl(
        `@Get('invoices') list() {}`,
        `@Controller('billing') @UseGuards(...APP_GUARDS)`,
      ),
    },
  ]),
  invalid: nest([
    {
      name: 'the whole header bag is not a credential header',
      code: ctl(
        `@Post('hook') receive(@Headers() headers: Record<string, string>) {}`,
      ),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a bare @Controller reference declares no path, and its routes are still checked',
      code: ctl(`@Get('invoices') list() {}`, `@Controller`),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a POST probe-named handler is a write, never a probe',
      code: ctl(`@Post('state') getStatus() {}`),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a recovery verb without "password" is not password recovery',
      code: ctl(`@Post('invoices') requestInvoice() {}`),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a POST at the root with no input is still a write',
      code: ctl(`@Post() trigger() {}`, `@Controller()`),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'only the path property of a @Controller({…}) is a path',
      code: ctl(
        `@Post() handle() {}`,
        `@Controller({ path: 'billing', version: 'public' })`,
      ),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a spread in @Controller({…}) options does not stop the path read',
      code: ctl(
        `@Post() handle() {}`,
        `@Controller({ ...versioned, path: 'billing' })`,
      ),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a method-level @UseGuards() naming nothing enforces nothing',
      code: ctl(`@Get('invoices') @UseGuards() list() {}`),
      errors: [{ messageId: 'emptyGuards' }],
    },
    {
      name: 'comparing two request values is not a secret check',
      code: ctl(`
        @Post('hook') receive(@Body() dto: HookDto, @Query('token') token: string) {
          if (dto.token !== token) throw new Error();
        }
      `),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'reading a token from a non-config object is not a configured secret',
      code: ctl(`
        @Post('hook') receive(@Query() query: Record<string, string>, @Body('token') token: string) {
          const params = new URLSearchParams(query);
          if (params.get('token') !== token) throw new Error();
        }
      `),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a comparison inside a function-expression callback is data processing',
      code: ctl(`
        @Get('items') list() {
          return this.items.filter(function (item) { return item.secret !== process.env.FILTER_TOKEN; });
        }
      `),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'using a secret without comparing it is not authentication',
      code: ctl(`
        @Get('items') list() {
          const header = 'Bearer ' + process.env.API_TOKEN;
          return this.http.get(this.url, header);
        }
      `),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'an array pattern with a hole in the handler does not stop the walk',
      code: ctl(`
        @Get('items') list() {
          const [, second] = this.items;
          return second;
        }
      `),
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a bare (uncalled) parameter decorator is not a Headers read',
      code: ctl(`@Get('items') list(@CurrentUser user: User) {}`),
      errors: [{ messageId: 'missingGuards' }],
    },
  ]),
});
ruleTester.run(
  'require-guards (mutation audit, spread guards)',
  requireGuards,
  {
    valid: nest([
      {
        // @found mutation testing
        name: 'FP: spread guards may include the required guard',
        code: ctl(
          `@Get('invoices') list() {}`,
          `@Controller('billing') @UseGuards(...APP_GUARDS)`,
        ),
        options: [{ requiredGuards: ['AdminGuard'] }],
      },
    ]),
    invalid: [],
  },
);
ruleTester.run('require-guards (mutation audit, config keys)', requireGuards, {
  valid: [],
  invalid: nest([
    {
      name: 'a config key held in a constant is not provably a secret',
      code: ctl(`
        @Post('hook') receive(@Query('token') token: string) {
          if (this.configService.get(HOOK_KEY) !== token) throw new Error();
        }
      `),
      errors: [{ messageId: 'missingGuards' }],
    },
  ]),
});

// A guard has to authenticate. Rate limiting runs for every caller, so a
// controller whose only guard is a throttler is as open as one with none.
ruleTester.run(
  'require-guards (throttler is not access control)',
  requireGuards,
  {
    valid: nest([
      {
        name: 'a throttler next to a real guard is still guarded',
        code: ctl(
          `@Get('users') list() {}`,
          `@Controller('admin') @UseGuards(ThrottlerGuard, JwtAuthGuard)`,
        ),
      },
      {
        // Authors put a throttler on a route they know is public and
        // abuse-prone. ghostfolio's passkey sign-in carries nothing else.
        name: 'a throttler alone off a privileged path is a public, rate-limited route',
        code: ctl(
          `@Post('webauthn/verify-authentication') attest() {}`,
          `@Controller('auth') @UseGuards(CustomThrottlerGuard)`,
        ),
      },
      {
        name: 'a handler-level throttler alone on an ordinary controller',
        code: ctl(
          `@Post() @UseGuards(CustomThrottlerGuard) create() {}`,
          `@Controller('user')`,
        ),
      },
      {
        name: 'a throttler the config names as the required guard satisfies it',
        code: ctl(
          `@Get('users') list() {}`,
          `@Controller('admin') @UseGuards(ThrottlerGuard)`,
        ),
        options: [{ requiredGuards: ['ThrottlerGuard'] }],
      },
    ]),
    invalid: nest([
      {
        // @found read against the guard model in #1599: ThrottlerGuard is rate limiting, not authentication
        name: 'FN: a class-level ThrottlerGuard alone leaves the admin API open',
        code: ctl(
          `@Delete('users/:id') remove() {}`,
          `@Controller('admin') @UseGuards(ThrottlerGuard)`,
        ),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        // @found read against the guard model in #1599: a ThrottlerGuard subclass is still not authentication
        name: 'FN: a ThrottlerGuard subclass on the handler alone leaves it open',
        code: ctl(
          `@Delete('users/:id') @UseGuards(ThrottlerBehindProxyGuard) remove() {}`,
          `@Controller('admin')`,
        ),
        errors: [{ messageId: 'missingGuards' }],
      },
    ]),
  },
);

// `@Controller()` takes a path, an array of paths, or an options object whose
// `path` is either. The public-route exemption has to read all of them.
ruleTester.run(
  'require-guards (Nest 12 controller path forms)',
  requireGuards,
  {
    valid: nest([
      {
        name: 'an array of controller paths that includes an auth entry point',
        code: ctl(`@Post() enter() {}`, `@Controller(['auth/login'])`),
      },
      {
        name: 'an options object whose path is an array, with a version',
        code: ctl(
          `@Post() enter() {}`,
          `@Controller({ path: ['sso', 'saml'], version: '1' })`,
        ),
      },
      {
        name: 'an options object with a path and a version, as Nest 12 apps write it',
        code: ctl(
          `@Post('login') enter() {}`,
          `@Controller({ path: 'auth', version: '1' })`,
        ),
      },
      {
        name: 'BY DESIGN: login is how a caller obtains a guard, so it is not reported',
        code: ctl(
          `@Post('login') login(@Body() credentials: Record<string, string>) {}`,
          `@Controller('auth')`,
        ),
      },
    ]),
    invalid: nest([
      {
        name: 'an options object with an array path stays in scope when no entry is public',
        code: ctl(
          `@Delete(':id') remove() {}`,
          `@Controller({ path: ['users', 'accounts'], version: '1' })`,
        ),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        // @found read the route decorator list against the NestJS docs while fixing #1599: @Sse is a route
        name: 'FN: a server-sent-events stream is a route and needs a guard',
        code: ctl(`@Sse('events') events() {}`, `@Controller('admin')`),
        errors: [{ messageId: 'missingGuards' }],
      },
    ]),
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// Intentionally public routes that one file proves, by binding rather than by
// name: a decorator the file itself builds from NestJS's `SetMetadata`, and a
// guard the file itself registers app-wide through `APP_GUARD`. The project
// scan only reads `*.module.ts`, `main.ts` and `bootstrap.ts`, so neither was
// visible to it.
// ─────────────────────────────────────────────────────────────────────────────
const route = `@Controller('catalog') class CatalogController {`;
ruleTester.run('require-guards (in-file public proof)', requireGuards, {
  valid: nest([
    {
      name: 'an arrow decorator that is SetMetadata(<public key>, true) is a public marker',
      code: `
        import { Controller, Get, SetMetadata } from '@nestjs/common';
        export const IS_PUBLIC_KEY = 'isPublic';
        export const Open = () => SetMetadata(IS_PUBLIC_KEY, true);
        ${route} @Open() @Get() list() {} }
      `,
    },
    {
      name: 'a function declaration returning SetMetadata with a literal key',
      code: `
        import { Controller, Get, SetMetadata } from '@nestjs/common';
        export function Open() { return SetMetadata('skip-auth', true); }
        ${route} @Open() @Get() list() {} }
      `,
    },
    {
      name: 'a SetMetadata import alias is followed, and a class-level marker covers every route',
      code: `
        import { Controller, Get, SetMetadata as Meta } from '@nestjs/common';
        const Open = () => Meta('public', true);
        @Open() @Controller('catalog') class CatalogController { @Get() list() {} }
      `,
    },
    {
      name: 'a bare (uncalled) marker reference counts like a call',
      code: `
        import { Controller, Get, SetMetadata } from '@nestjs/common';
        const Open = SetMetadata('isPublic', true);
        ${route} @Open @Get() list() {} }
      `,
    },
    {
      name: 'a guard bound to APP_GUARD in the same file is a global guard',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_GUARD } from '@nestjs/core';
        ${route} @Get() list() {} }
        @Module({ controllers: [CatalogController], providers: [{ provide: APP_GUARD, useClass: JwtGuard }] })
        class CatalogModule {}
      `,
    },
    {
      name: 'an aliased APP_GUARD and a factory provider are global guards',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_GUARD as GLOBAL_GUARD } from '@nestjs/core';
        ${route} @Get() list() {} }
        @Module({ providers: [{ provide: GLOBAL_GUARD, useFactory: () => new JwtGuard() }] })
        class CatalogModule {}
      `,
    },
    {
      name: 'a global guard that only extends a non-throttler base is still a guard',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_GUARD } from '@nestjs/core';
        class JwtGuard extends AuthBase {}
        ${route} @Get() list() {} }
        @Module({ providers: [{ provide: APP_GUARD, useClass: JwtGuard }] })
        class CatalogModule {}
      `,
    },
  ]),
  invalid: nest([
    {
      name: 'a SetMetadata marker with a non-public key is not a public marker',
      code: `
        import { Controller, Get, SetMetadata } from '@nestjs/common';
        const Open = () => SetMetadata('featured', true);
        ${route} @Open() @Get() list() {} }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'SetMetadata(<public key>, false) marks the route as not public',
      code: `
        import { Controller, Get, SetMetadata } from '@nestjs/common';
        const Open = () => SetMetadata('isPublic', false);
        ${route} @Open() @Get() list() {} }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: "a SetMetadata that is not NestJS's own proves nothing",
      code: `
        import { Controller, Get } from '@nestjs/common';
        import { SetMetadata } from './my-metadata';
        const Open = () => SetMetadata('isPublic', true);
        ${route} @Open() @Get() list() {} }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a metadata key that is not a static string cannot be shown public',
      code: `
        import { Controller, Get, SetMetadata } from '@nestjs/common';
        const Open = (key: string) => SetMetadata(key, true);
        ${route} @Open('isPublic') @Get() list() {} }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a decorator factory that is not a call to SetMetadata proves nothing',
      code: `
        import { Controller, Get } from '@nestjs/common';
        const Open = () => makeMarker('isPublic', true);
        ${route} @Open() @Get() list() {} }
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'allowPublicDecorator: false turns the in-file marker off too',
      code: `
        import { Controller, Get, SetMetadata } from '@nestjs/common';
        const Open = () => SetMetadata('isPublic', true);
        ${route} @Open() @Get() list() {} }
      `,
      options: [{ allowPublicDecorator: false }],
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'an APP_GUARD that is not from @nestjs/core proves nothing',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_GUARD } from './tokens';
        ${route} @Get() list() {} }
        @Module({ providers: [{ provide: APP_GUARD, useClass: JwtGuard }] })
        class CatalogModule {}
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a throttler bound to APP_GUARD authenticates nobody',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_GUARD } from '@nestjs/core';
        ${route} @Get() list() {} }
        @Module({ providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }] })
        class CatalogModule {}
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a class that extends a throttler authenticates nobody either',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_GUARD } from '@nestjs/core';
        class RateGuard extends ThrottlerGuard {}
        ${route} @Get() list() {} }
        @Module({ providers: [{ provide: APP_GUARD, useClass: RateGuard }] })
        class CatalogModule {}
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'APP_PIPE is not a guard',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_PIPE } from '@nestjs/core';
        ${route} @Get() list() {} }
        @Module({ providers: [{ provide: APP_PIPE, useClass: ValidationPipe }] })
        class CatalogModule {}
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'declarations that are not a marker (re-export, no initialiser, no arguments) prove nothing',
      code: `
        import { Controller, Get, Module, SetMetadata } from '@nestjs/common';
        import { APP_GUARD } from '@nestjs/core';
        let Pending;
        const Empty = () => SetMetadata();
        const NoValue = () => SetMetadata('isPublic');
        export { Pending };
        ${route} @Empty() @NoValue() @Get() list() {} }
        @Module({ providers: [{ ...base, [dynamicKey]: 1, provide: APP_GUARD, useFactory: undefined, useClass: ThrottlerGuard }] })
        class CatalogModule {}
      `,
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'detectGlobalGuards: false ignores the in-file registration',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_GUARD } from '@nestjs/core';
        ${route} @Get() list() {} }
        @Module({ providers: [{ provide: APP_GUARD, useClass: JwtGuard }] })
        class CatalogModule {}
      `,
      options: [{ detectGlobalGuards: false }],
      errors: [{ messageId: 'missingGuards' }],
    },
    {
      name: 'a required guard is not satisfied by an unnamed global one',
      code: `
        import { Controller, Get, Module } from '@nestjs/common';
        import { APP_GUARD } from '@nestjs/core';
        ${route} @Get() list() {} }
        @Module({ providers: [{ provide: APP_GUARD, useClass: JwtGuard }] })
        class CatalogModule {}
      `,
      options: [{ requiredGuards: ['RolesGuard'] }],
      errors: [{ messageId: 'missingGuards' }],
    },
  ]),
});

/**
 * A project decorator around `UseGuards`, followed to where it is written.
 * line/abc-user-feedback guards its admin routes with `@SuperUser()`
 * (`applyDecorators(UseGuards(JwtAuthGuard, SuperUserGuard))`, in another
 * file), and `require-guards` reported each of them. That repository registers
 * no global guard at all (no `APP_GUARD`, no `useGlobalGuards`), so the fix is
 * to read the wrapper, not to assume a global one.
 */
describe('a decorator that wraps UseGuards', () => {
  const root = mkdtempSync(join(tmpdir(), 'nest-guards-wrapper-'));
  const write = (name: string, text: string): string => {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    return file;
  };
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  write(
    'lib/super-user.decorator.ts',
    `import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { SuperUserGuard } from './super-user.guard';
export function SuperUser() {
  return applyDecorators(UseGuards(JwtAuthGuard, SuperUserGuard));
}`,
  );
  write(
    'lib/compose.ts',
    `import { applyDecorators, SetMetadata, UseGuards, Controller } from '@nestjs/common';
import { SuperUser } from './super-user.decorator';
export const Guarded = UseGuards(JwtAuthGuard);
export const Nested = () => applyDecorators(SuperUser());
export const Loop: any = applyDecorators(Loop);
export const OnlyMetadata = () => applyDecorators(SetMetadata('roles', ['admin']));
export function Sometimes(on: boolean) {
  if (on) return applyDecorators(UseGuards(JwtAuthGuard));
  return applyDecorators(SetMetadata('x', 1));
}
export function FallsOff(on: boolean) {
  if (on) return applyDecorators(UseGuards(JwtAuthGuard));
}
export function Throttled() {
  return applyDecorators(UseGuards(ThrottlerGuard));
}
import { UseGuards as Foreign } from 'some-other-lib';
export function NotNest() { return Foreign(JwtAuthGuard); }
export function ForeignWrap() { return Foreign(UseGuards(JwtAuthGuard)); }`,
  );
  write(
    'lib/index.ts',
    `export * from './super-user.decorator';
export * from './compose';`,
  );
  const controller = (decorator: string, imports: string): string => `
${imports}
@Controller('tenants')
class TenantController {
  ${decorator}
  @Put()
  update() {}
}`;
  const at = join(root, 'tenants/tenant.controller.ts');
  const from = (names: string) => `import { ${names} } from '../lib';`;

  ruleTester.run('require-guards (wrapped UseGuards)', requireGuards, {
    valid: nest([
      {
        name: 'a helper imported through an export * barrel',
        filename: at,
        code: controller('@SuperUser()', from('SuperUser')),
      },
      {
        name: 'a helper imported from its own file',
        filename: at,
        code: controller(
          '@SuperUser()',
          `import { SuperUser } from '../lib/super-user.decorator';`,
        ),
      },
      {
        name: 'a constant bound to UseGuards, used bare',
        filename: at,
        code: controller('@Guarded', from('Guarded')),
      },
      {
        name: 'a helper that wraps another helper',
        filename: at,
        code: controller('@Nested()', from('Nested')),
      },
      {
        name: 'a helper on the controller class',
        filename: at,
        code: `${from('SuperUser')}
@SuperUser()
@Controller('tenants')
class TenantController {
  @Put()
  update() {}
}`,
      },
      {
        name: 'a helper defined in the same file',
        code: `
import { applyDecorators, UseGuards } from '@nestjs/common';
function Admin() { return applyDecorators(UseGuards(AdminGuard)); }
@Controller('tenants')
class TenantController {
  @Admin()
  @Put()
  update() {}
}`,
      },
    ]),
    invalid: nest([
      {
        name: 'the same route with no decorator is still reported',
        filename: at,
        code: controller('', from('SuperUser')),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a helper that only sets metadata guards nothing',
        filename: at,
        code: controller('@OnlyMetadata()', from('OnlyMetadata')),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a helper that guards on only some paths is not proof',
        filename: at,
        code: controller('@Sometimes(true)', from('Sometimes')),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a helper that can fall off its end without returning is not proof',
        filename: at,
        code: controller('@FallsOff(true)', from('FallsOff')),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a UseGuards from another package is not the NestJS one',
        filename: at,
        code: controller('@NotNest()', from('NotNest')),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a call that is not applyDecorators does not pass its arguments through',
        filename: at,
        code: controller('@ForeignWrap()', from('ForeignWrap')),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a self-referencing helper terminates and proves nothing',
        filename: at,
        code: controller('@Loop', from('Loop')),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a helper that only installs a throttler is not authentication',
        filename: at,
        // On a path that names itself privileged; elsewhere a throttler alone
        // is read as a deliberately public route and stays silent.
        code: controller('@Throttled()', from('Throttled')).replace(
          "'tenants'",
          "'admin/tenants'",
        ),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a helper that cannot be resolved (path alias) is not assumed to guard',
        filename: at,
        code: controller(
          '@SuperUser()',
          `import { SuperUser } from '@app/auth';`,
        ),
        errors: [{ messageId: 'missingGuards' }],
      },
      {
        name: 'a wrapped guard does not satisfy a different required guard',
        filename: at,
        code: controller('@SuperUser()', from('SuperUser')),
        options: [{ requiredGuards: ['RolesGuard'] }],
        errors: [{ messageId: 'missingRequiredGuard' }],
      },
    ]),
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// A guard NestJS cannot run (intent nestjs-nest-v12.5.0-unrunnable-guard).
// Before nest 12.5.0 / 11.2.10, `pickEnhancer` handed back a value with no
// `canActivate` and the consumer skipped it: the route served unguarded. Decided
// from the declaration in this file, never from the name.
// ─────────────────────────────────────────────────────────────────────────────
const unrunnableFixture = `
import { Controller, Get, UseGuards, mixin } from '@nestjs/common';
export function RoleGuard(role: string) {
  class RoleGuardMixin {
    canActivate() {
      return role === 'admin';
    }
  }
  return mixin(RoleGuardMixin);
}
export abstract class AuthPort {
  abstract canActivate(): boolean;
}
@Controller('users')
export class UsersController {
  @UseGuards(RoleGuard) @Get('a') a() {}
  @UseGuards(AuthPort) @Get('b') b() {}
  @Get('c') c() {}
}`;
ruleTester.run('require-guards (unrunnable guard)', requireGuards, {
  valid: [
    {
      name: 'a factory called with its argument returns a runnable guard',
      code: `
import { Controller, Get, UseGuards, mixin } from '@nestjs/common';
export function RoleGuard(role: string) {
  class M { canActivate() { return role === 'admin'; } }
  return mixin(M);
}
@Controller('users')
export class UsersController {
  @UseGuards(RoleGuard('admin')) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'a class inheriting canActivate from a same-file base runs',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
class BaseGuard { canActivate() { return true; } }
class AdminGuard extends BaseGuard {}
@Controller('users')
export class UsersController {
  @UseGuards(AdminGuard) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'a base class this file cannot read is not guessed unrunnable',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
class JwtGuard extends AuthGuard('jwt') {}
@Controller('users')
export class UsersController {
  @UseGuards(JwtGuard) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'canActivate as a class property runs',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
class KeyGuard { canActivate = () => true; }
@Controller('users')
export class UsersController {
  @UseGuards(KeyGuard) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'one runnable guard beside an unrunnable one still guards',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
abstract class Port { abstract canActivate(): boolean; }
class RealGuard { canActivate() { return true; } }
@Controller('users')
export class UsersController {
  @UseGuards(Port, RealGuard) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'an imported binding is not followed, so it stays accepted',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
import { RoleGuard } from './role.guard';
@Controller('users')
export class UsersController {
  @UseGuards(RoleGuard) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'a function whose results are unknown (no return) is not guessed unrunnable',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
function Helper() {}
@Controller('users')
export class UsersController {
  @UseGuards(Helper) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'a function returning an object literal may run',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
function LiteralGuard() { return { canActivate: () => true }; }
@Controller('users')
export class UsersController {
  @UseGuards(LiteralGuard) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'a function with one object-literal return among others may run',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
function MixedGuard(open: boolean) {
  if (open) return { canActivate: () => true };
  return null;
}
@Controller('users')
export class UsersController {
  @UseGuards(MixedGuard) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
    {
      name: 'an extends cycle ends and is not guessed unrunnable',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
class LoopA extends LoopB {}
class LoopB extends LoopA {}
@Controller('users')
export class UsersController {
  @UseGuards(LoopA) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
    },
  ],
  invalid: [
    {
      name: 'a class with members but no canActivate cannot run',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
class HelperGuard { check() { return true; } ready = true; }
@Controller('users')
export class UsersController {
  @UseGuards(HelperGuard) @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
      errors: [
        {
          messageId: 'unrunnableGuard',
          data: { name: 'a', guard: 'HelperGuard' },
        },
      ],
    },
    {
      name: 'the intent fixture reports lines 16, 17 and 18',
      code: unrunnableFixture,
      options: [{ detectGlobalGuards: false }],
      errors: [
        {
          messageId: 'unrunnableGuard',
          line: 16,
          data: { name: 'a', guard: 'RoleGuard' },
        },
        {
          messageId: 'unrunnableGuard',
          line: 17,
          data: { name: 'b', guard: 'AuthPort' },
        },
        { messageId: 'missingGuards', line: 18 },
      ],
    },
    {
      name: 'an unrunnable guard on the controller leaves its routes open',
      code: `
import { Controller, Get, UseGuards } from '@nestjs/common';
class NoopGuard {}
@UseGuards(NoopGuard)
@Controller('users')
export class UsersController {
  @Get('a') a() {}
}`,
      options: [{ detectGlobalGuards: false }],
      errors: [
        {
          messageId: 'unrunnableGuard',
          data: { name: 'a', guard: 'NoopGuard' },
        },
      ],
    },
  ],
});

describe('unrunnableGuard metadata', () => {
  it('is reported as missing authentication, CWE-306 at 7.5', () => {
    expect(requireGuards.meta.messages.unrunnableGuard).toContain('CWE-306');
    expect(requireGuards.meta.messages.unrunnableGuard).toContain('7.5');
  });
});
