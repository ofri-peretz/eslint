/**
 * Tests for no-sensitive-payload rule
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSensitivePayload } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

describe('no-sensitive-payload', () => {
  describe('Valid Code - Safe Payloads', () => {
    ruleTester.run('valid - standard claims', noSensitivePayload, {
      valid: [
        {
          // A dynamic method on a JWT client names nothing, so `isJwtLibraryCall`
          // cannot say this is a sign operation. The negative half of resolving
          // string subscripts: `jwt['sign']` is a sign, `jwt[m]` is not knowable.
          name: 'a dynamic method on a jwt client is not a sign operation',
          code: `import jwt from 'jsonwebtoken';\nfunction f(m) { jwt[m]({ password: 'x' }, secret); }`,
        },
        // Standard JWT claims
        {
          name: 'a subject and a role',
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ sub: 'user123', role: 'admin' }, secret);`,
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ userId: '123', permissions: [] }, secret);`,
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ sub: 'user', iss: 'auth', aud: 'api', exp: 123 }, secret);`,
        },
        // Variable reference (cannot analyze)
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign(payload, secret);`,
        },
        // Verify operation (not checked)
        {
          code: `import jwt from 'jsonwebtoken';
jwt.verify(token, secret);`,
        },
        // No arguments
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign();`,
        },
        // Non-JWT sign function
        {
          code: `import jwt from 'jsonwebtoken';
sign(payload, secret);`,
        },
        // Similar but non-sensitive names
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ passwordResetToken: false }, secret);`,
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ emailVerified: true }, secret);`,
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ phoneVerified: true }, secret);`,
        },
      ],
      invalid: [],
    });
  });

  describe('Invalid Code - Password Fields', () => {
    ruleTester.run('invalid - password variations', noSensitivePayload, {
      valid: [],
      invalid: [
        {
          name: 'a password inside a token anyone can base64-decode',
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ password: 'secret123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ passwd: 'abc' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ pwd: '123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ pass: 'xyz' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
      ],
    });
  });

  describe('Invalid Code - PII Fields', () => {
    ruleTester.run(
      'invalid - personal identifiable information',
      noSensitivePayload,
      {
        valid: [],
        invalid: [
          // Email
          {
            code: `import jwt from 'jsonwebtoken';
jwt.sign({ email: 'user@example.com' }, secret);`,
            errors: [{ messageId: 'sensitivePayloadField' }],
          },
          {
            code: `import jwt from 'jsonwebtoken';
jwt.sign({ emailAddress: 'user@test.com' }, secret);`,
            errors: [{ messageId: 'sensitivePayloadField' }],
          },
          // Phone
          {
            code: `import jwt from 'jsonwebtoken';
jwt.sign({ phone: '555-1234' }, secret);`,
            errors: [{ messageId: 'sensitivePayloadField' }],
          },
          {
            code: `import jwt from 'jsonwebtoken';
jwt.sign({ phoneNumber: '1234567890' }, secret);`,
            errors: [{ messageId: 'sensitivePayloadField' }],
          },
          // SSN
          {
            code: `import jwt from 'jsonwebtoken';
jwt.sign({ ssn: '123-45-6789' }, secret);`,
            errors: [{ messageId: 'sensitivePayloadField' }],
          },
          // Address
          {
            code: `import jwt from 'jsonwebtoken';
jwt.sign({ address: '123 Main St' }, secret);`,
            errors: [{ messageId: 'sensitivePayloadField' }],
          },
          // DOB
          {
            code: `import jwt from 'jsonwebtoken';
jwt.sign({ dob: '1990-01-01' }, secret);`,
            errors: [{ messageId: 'sensitivePayloadField' }],
          },
          {
            code: `import jwt from 'jsonwebtoken';
jwt.sign({ dateOfBirth: '1990-01-01' }, secret);`,
            errors: [{ messageId: 'sensitivePayloadField' }],
          },
        ],
      },
    );
  });

  describe('Invalid Code - Financial Fields', () => {
    ruleTester.run('invalid - financial data', noSensitivePayload, {
      valid: [],
      invalid: [
        // Credit card (camelCase)
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ creditCard: '4111111111111111' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        // Credit card (snake_case)
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ credit_card: '4111111111111111' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        // Card number
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ cardNumber: '1234' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        // CVV
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ cvv: '123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ cvc: '456' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        // PIN
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ pin: '1234' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        // Bank account
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ bankAccount: '123456' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ accountNumber: '789' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ routingNumber: '111' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
      ],
    });
  });

  describe('Invalid Code - API Keys and Secrets', () => {
    ruleTester.run('invalid - secrets and keys', noSensitivePayload, {
      valid: [],
      invalid: [
        // API key variations
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ apiKey: 'sk_live_123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ api_key: 'sk_live_123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        // Secret
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ secret: 'abc123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        // Token fields
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ accessToken: 'abc123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ refreshToken: 'xyz789' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ bearerToken: 'bearer123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        // Private key
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ privateKey: '-----BEGIN RSA' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ secretKey: 'key123' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
      ],
    });
  });

  describe('Invalid Code - Multiple Sensitive Fields', () => {
    ruleTester.run('invalid - multiple violations', noSensitivePayload, {
      valid: [],
      invalid: [
        // Two sensitive fields - should report both
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ email: 'user@test.com', phone: '555-1234' }, secret);`,
          errors: [
            { messageId: 'sensitivePayloadField' },
            { messageId: 'sensitivePayloadField' },
          ],
        },
        // Mixed valid and invalid
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ sub: 'user', password: 'secret' }, secret);`,
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
      ],
    });
  });

  describe('Edge Cases - Custom Configuration', () => {
    ruleTester.run('custom sensitive fields', noSensitivePayload, {
      valid: [],
      invalid: [
        // Test additionalSensitiveFields option
        {
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ customSecret: 'value' }, secret);`,
          options: [{ additionalSensitiveFields: ['customsecret'] }],
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
        {
          // The documented config spells the field as it is written in code;
          // keys are compared lowercased, so the option must be too. Found by
          // the fidelity model.
          name: 'an additional field configured in camelCase',
          code: `import jwt from 'jsonwebtoken';
jwt.sign({ sub: user.id, internalId: user.internalId }, secret);`,
          options: [
            { additionalSensitiveFields: ['customSecret', 'internalId'] },
          ],
          errors: [{ messageId: 'sensitivePayloadField' }],
        },
      ],
    });
  });
});

// ---------------------------------------------------------------------------
// FP/FN audit 2026-10
// ---------------------------------------------------------------------------
describe('no-sensitive-payload — audit 2026-10', () => {
  ruleTester.run('structural payload resolution', noSensitivePayload, {
    valid: [
      {
        name: 'a jose builder with harmless claims',
        code: `import { SignJWT } from 'jose';
await new SignJWT({ sub: user.id }).setProtectedHeader({ alg: 'ES256' }).sign(key);`,
      },
      {
        name: 'a payload from a parameter cannot be seen',
        code: `import jwt from 'jsonwebtoken';
export const f = (payload) => jwt.sign(payload, key);`,
      },
      {
        name: 'passwordChangedAt is a timestamp, not a password',
        code: `import jwt from 'jsonwebtoken';
jwt.sign({ sub, passwordChangedAt: t }, key);`,
      },
    ],
    invalid: [
      {
        name: 'FN-6: the payload built in a const one statement up',
        code: `import jwt from 'jsonwebtoken';
const payload = { sub: user.id, password: user.password };
jwt.sign(payload, key);`,
        errors: [{ messageId: 'sensitivePayloadField' }],
      },
      {
        name: 'FN-6: a password hash is still sensitive',
        code: `import jwt from 'jsonwebtoken';
jwt.sign({ sub: user.id, passwordHash: user.passwordHash }, key);`,
        errors: [{ messageId: 'sensitivePayloadField' }],
      },
      {
        name: 'FN-6: a spread of a resolvable const',
        code: `import jwt from 'jsonwebtoken';
const extra = { ssn: user.ssn };
jwt.sign({ sub, ...extra }, key);`,
        errors: [{ messageId: 'sensitivePayloadField' }],
      },
      {
        name: "FN-2: jose's claims live in the SignJWT constructor",
        code: `import { SignJWT } from 'jose';
await new SignJWT({ sub: user.id, password: user.password }).setProtectedHeader({ alg: 'HS256' }).sign(key);`,
        errors: [{ messageId: 'sensitivePayloadField' }],
      },
      {
        name: 'FN-3: NestJS signAsync payload',
        code: `import { JwtService } from '@nestjs/jwt';
export const f = (svc, user) => svc.signAsync({ sub: user.id, password: user.password });`,
        errors: [{ messageId: 'sensitivePayloadField' }],
      },
    ],
  });
});

// ---------------------------------------------------------------------------
// Zero-deferral pass (audit 2026-10): a whole record spread into the claims.
// ---------------------------------------------------------------------------
describe('no-sensitive-payload — whole-record spread', () => {
  ruleTester.run('spread of an unresolvable object', noSensitivePayload, {
    valid: [
      {
        name: 'a spread of a same-file object literal with harmless claims',
        code: `import jwt from 'jsonwebtoken';
const base = { iss: 'api', aud: 'web' };
jwt.sign({ ...base, sub }, key);`,
      },
      {
        name: 'a spread of a value followed through a let and a function return',
        code: `import jwt from 'jsonwebtoken';
function claimsFor(id) { return { sub: id, scope: 'read' }; }
let claims = claimsFor(user.id);
jwt.sign({ ...claims }, key);`,
      },
      {
        name: 'a spread of a member read off a same-file object literal',
        code: `import jwt from 'jsonwebtoken';
const config = { claims: { iss: 'api' } };
jwt.sign({ ...config.claims, sub }, key);`,
      },
      {
        // homebridge-config-ui-x auth.service.ts: the spread is the result of
        // a method of the same class that returns an explicit literal.
        name: 'a spread of a same-class method that returns a literal of harmless claims',
        code: `import { JwtService } from '@nestjs/jwt';
class AuthService {
  constructor(private jwtService: JwtService) {}
  async authenticate(u) {
    return { username: u.username, admin: u.admin, otpLegacySecret: u.otp || false };
  }
  async signIn(u) {
    const user = await this.authenticate(u);
    return this.jwtService.sign({ ...user, sessionStartedAt: 1 });
  }
}`,
      },
      {
        name: 'a same-class method declared with a quoted name',
        code: `import { JwtService } from '@nestjs/jwt';
class AuthService {
  constructor(private jwtService: JwtService) {}
  async ['authenticate'](u) {
    return { username: u.username };
  }
  async signIn(u) {
    const user = await this.authenticate(u);
    return this.jwtService.sign({ ...user, at: 1 });
  }
}`,
      },
    ],
    invalid: [
      {
        name: 'a same-class method whose returned literal carries a sensitive key',
        code: `import { JwtService } from '@nestjs/jwt';
class AuthService {
  constructor(private jwtService: JwtService) {}
  async authenticate(u) {
    return { username: u.username, password: u.hash };
  }
  async signIn(u) {
    const user = await this.authenticate(u);
    return this.jwtService.sign({ ...user, at: 1 });
  }
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a same-class method whose returned literal has a key that cannot be read',
        code: `import { JwtService } from '@nestjs/jwt';
class AuthService {
  constructor(private jwtService: JwtService) {}
  async authenticate(u, k) {
    return { [k]: u.value };
  }
  async signIn(u, k) {
    const user = await this.authenticate(u, k);
    return this.jwtService.sign({ ...user, at: 1 });
  }
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a this-method call outside any class cannot be followed',
        code: `import jwt from 'jsonwebtoken';
async function signIn(u) {
  const user = await this.authenticate(u);
  return jwt.sign({ ...user, at: 1 }, key);
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a this-method the class does not declare (inherited) cannot be followed',
        code: `import { JwtService } from '@nestjs/jwt';
class AuthService extends Base {
  constructor(private jwtService: JwtService) {}
  async signIn(u) {
    const user = await this.authenticate(u);
    return this.jwtService.sign({ ...user, at: 1 });
  }
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a this-method named by a runtime value cannot be followed',
        code: `import { JwtService } from '@nestjs/jwt';
class AuthService {
  constructor(private jwtService: JwtService) {}
  async signIn(u, m) {
    const user = await this[m](u);
    return this.jwtService.sign({ ...user, at: 1 });
  }
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a same-class method with a second, opaque return',
        code: `import { JwtService } from '@nestjs/jwt';
class AuthService {
  constructor(private jwtService: JwtService) {}
  async authenticate(u) {
    if (u.legacy) return u;
    return { username: u.username };
  }
  async signIn(u) {
    const user = await this.authenticate(u);
    return this.jwtService.sign({ ...user, at: 1 });
  }
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a same-class method that returns a record with an opaque spread',
        code: `import { JwtService } from '@nestjs/jwt';
class AuthService {
  constructor(private jwtService: JwtService) {}
  async authenticate(u) {
    return { ...u, username: u.username };
  }
  async signIn(u) {
    const user = await this.authenticate(u);
    return this.jwtService.sign({ ...user, at: 1 });
  }
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        // @found FN-6b, harness-reproduced FP/FN audit 2026-10-10 (benchmarks/audits/2026-10-10-fp-fn-jwt-security.md)
        name: 'FN: the whole user record spread into the token',
        code: `import jwt from 'jsonwebtoken';
export function issue(user) {
  return jwt.sign({ ...user }, process.env.JWT_SECRET, { expiresIn: '1h' });
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        // @found FN-6b, reasoned during the 2026-10-10 zero-deferral pass
        name: 'FN: a database row spread into the token',
        code: `import jwt from 'jsonwebtoken';
export async function issue(id) {
  const row = await prisma.user.findUnique({ where: { id } });
  return jwt.sign({ ...row, role: 'user' }, key);
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: "a call result spread into jose's claims",
        code: `import { SignJWT } from 'jose';
await new SignJWT({ ...(await loadProfile(id)) }).setProtectedHeader({ alg: 'HS256' }).sign(key);`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a spread of a destructured const that cannot be resolved',
        code: `import jwt from 'jsonwebtoken';
const { profile } = await getSession();
jwt.sign({ sub, ...profile }, key);`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
    ],
  });
});

// ---------------------------------------------------------------------------
// Pinned corpus (PR #1192): a JAR request object (RFC 9101). Its claims ARE
// the authorization request parameters, so spreading them in is the point.
// Recognised structurally by the claims RFC 9101 defines for it: `client_id`,
// with `iss` set to that same client id and an `aud` (the authorization
// server), or with `response_type` / `redirect_uri`.
// ---------------------------------------------------------------------------
describe('no-sensitive-payload — JAR request objects', () => {
  ruleTester.run('authorization request objects', noSensitivePayload, {
    valid: [
      {
        // @found pinned corpus auth0/express-openid-connect:lib/client.js:376
        name: 'FP: a JAR request object carries the authorization parameters by design',
        code: `const { SignJWT } = require('jose');
async function buildRequestObject(authParams, config, audience) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    ...authParams,
    client_id: config.clientID,
    iss: config.clientID,
    aud: audience,
    jti: id(),
    iat: now,
    nbf: now,
    exp: now + 60,
  };
  return new SignJWT(payload).setProtectedHeader({ alg: config.alg }).sign(key);
}`,
      },
    ],
    invalid: [
      {
        // PR #1195 review (CodeRabbit): this case used to be VALID. Naming
        // `response_type` beside `client_id` suppressed EVERY spread, so a
        // whole user record rode in unreported. Only a spread whose source is
        // established as the authorization parameters is suppressed now.
        name: 'a response_type beside client_id does not establish what a spread holds',
        code: `import jwt from 'jsonwebtoken';
export const requestObject = (params) =>
  jwt.sign({ ...params, client_id: cid, response_type: 'code' }, key, { expiresIn: 60 });`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        // @found PR #1195 review (CodeRabbit, no-sensitive-payload/index.ts:177-179)
        name: 'FN: a user record spread beside request-object claims',
        code: `import jwt from 'jsonwebtoken';
export const issue = (user) => jwt.sign({ ...user, client_id: cid, response_type: 'code' }, key);`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a call result spread into a signed request object is still a record',
        code: `import jwt from 'jsonwebtoken';
export async function build(config, audience) {
  return jwt.sign({ ...(await loadUser()), client_id: config.clientID, iss: config.clientID, aud: audience }, key);
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: "only the builder's own parameters are taken as the request parameters",
        code: `import jwt from 'jsonwebtoken';
export async function build(authParams, config, audience) {
  return jwt.sign(
    { ...authParams, ...(await loadUser()), client_id: config.clientID, iss: config.clientID, aud: audience },
    key,
  );
}`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a module-level value spread into a signed request object is not a builder parameter',
        code: `import jwt from 'jsonwebtoken';
import { defaults } from './defaults';
export const build = (config, audience) =>
  jwt.sign({ ...defaults, client_id: config.clientID, iss: config.clientID, aud: audience }, key);`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a client_id claim alone does not make a token a request object',
        code: `import jwt from 'jsonwebtoken';
export const issue = (user) => jwt.sign({ ...user, client_id: cid }, key);`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'an iss that is not the client id is not a JAR request object',
        code: `import jwt from 'jsonwebtoken';
export const issue = (user) => jwt.sign({ ...user, client_id: cid, iss: issuer, aud }, key);`,
        errors: [{ messageId: 'wholeRecordSpread' }],
      },
      {
        name: 'a JAR request object still may not carry a password',
        code: `import jwt from 'jsonwebtoken';
export const req = (params) =>
  jwt.sign({ ...params, client_id: cid, iss: cid, aud, password: pw }, key);`,
        errors: [{ messageId: 'sensitivePayloadField' }],
      },
    ],
  });
});

// ---------------------------------------------------------------------------
// Edges pinned by mutation testing (npm run mutation -- --plugin jwt-security).
// Each fixture is the input that tells the rule apart from a Stryker mutant
// that survived the suite above; see docs/MUTATION_TESTING.md.
// ---------------------------------------------------------------------------

ruleTester.run('mutation-guided edges', noSensitivePayload, {
  valid: [
    {
      name: 'a computed key the file cannot name is not judged',
      code: `import jwt from 'jsonwebtoken';
jwt.sign({ [field]: value }, key);`,
    },
  ],
  invalid: [
    {
      name: 'an aud alone does not make a params spread a signed request object',
      code: `import jwt from 'jsonwebtoken';
export function build(params) {
  return jwt.sign({ ...params, aud: 'https://as.example' }, key);
}`,
      errors: [{ messageId: 'wholeRecordSpread' }],
    },
  ],
});
