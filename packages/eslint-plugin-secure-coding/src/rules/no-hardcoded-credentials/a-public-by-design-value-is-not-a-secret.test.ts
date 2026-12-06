/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Values a vendor or a document publishes on purpose.
 *
 * Found by hand-verifying adopter reports:
 *
 *   - A Supabase `anon` key is a JWT whose claims say `role: "anon"`. It is
 *     compiled into every browser bundle and grants only what row-level
 *     security grants an unauthenticated caller. Reported as a hard-coded JWT.
 *   - OpenAPI / Swagger / Joi sample values (`example: '...'`) are rendered
 *     into generated documentation, not used as credentials.
 *
 * The role is read from the token's claims, so a `service_role` token, any other
 * role, and a value that does not decode keep reporting. A real-looking value
 * next to an `example` sibling reports too.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';

import { noHardcodedCredentials } from './index';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

// Assembled at run time so the fixtures are not Stripe-shaped literals in source.
const SK = ['sk', 'live', ''].join('_');

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyMDAwMDAwMDAwfQ.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const SERVICE_ROLE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjIwMDAwMDAwMDB9.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const AUTHENTICATED_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1MSIsInJvbGUiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoyMDAwMDAwMDAwfQ.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

ruleTester.run(
  'a public-by-design value is not a secret',
  noHardcodedCredentials,
  {
    valid: [
      {
        name: 'a Supabase anon key in a client module',
        code: `export const supabaseKey = '${ANON_KEY}';`,
      },
      {
        name: 'the anon key as a property of a config object',
        code: `export const config = { supabaseAnonKey: '${ANON_KEY}' };`,
      },
      {
        name: 'an OpenAPI example payload',
        code: "const spec = { requestBody: { example: { token: 'whsec_9f8e7d6c5b4a39281706f5e4d3c2b1a0' } } };",
      },
      {
        name: 'an examples array in an OpenAPI schema',
        code:
          "const schema = { properties: { apiKey: { examples: ['" +
          SK +
          "9f8e7d6c5b4a39281706f5e4'] } } };",
      },
      {
        name: 'a Swagger decorator example',
        code:
          "class Dto { @ApiProperty({ example: '" +
          SK +
          "9f8e7d6c5b4a39281706f5e4' }) apiKey!: string; }",
      },
      {
        name: 'a Joi example call',
        code:
          "const schema = Joi.string().example('" +
          SK +
          "9f8e7d6c5b4a39281706f5e4');",
      },
    ],
    invalid: [
      {
        name: 'a service_role key stays a secret',
        code: `const supabaseKey = '${SERVICE_ROLE_KEY}';`,
        errors: [{ messageId: 'useEnvironmentVariable', suggestions: 2 }],
      },
      {
        name: 'a token for a signed-in role stays a secret',
        code: `const supabaseKey = '${AUTHENTICATED_KEY}';`,
        errors: [{ messageId: 'useEnvironmentVariable', suggestions: 2 }],
      },
      {
        name: 'a JWT-shaped value that does not decode stays a secret',
        code: "const token = 'eyJhbGciOiJIUzI1NiJ9.eyJ.c2lnbmF0dXJlLXNpZ25hdHVyZS1zaWduYXR1cmU';",
        errors: [{ messageId: 'useEnvironmentVariable', suggestions: 2 }],
      },
      {
        name: 'a JWT whose payload is not an object stays a secret',
        code: "const token = 'eyJhbGciOiJIUzI1NiJ9.MTIzNDU2Nzg5MDEyMzQ1Njc4OTA.c2lnbmF0dXJlLXNpZ25hdHVyZS1zaWduYXR1cmU';",
        errors: [{ messageId: 'useEnvironmentVariable', suggestions: 2 }],
      },
      {
        name: 'a real-looking value beside an example is still reported',
        code:
          "const doc = { example: 'sample', apiKey: '" +
          SK +
          "4eC39HqLyjWDarjtT1zdp7dc' };",
        errors: [{ messageId: 'useEnvironmentVariable', suggestions: 2 }],
      },
      {
        name: 'a value under a key that merely contains example is reported',
        code:
          "const cfg = { exampleKey: '" + SK + "4eC39HqLyjWDarjtT1zdp7dc' };",
        errors: [{ messageId: 'useEnvironmentVariable', suggestions: 2 }],
      },
      {
        name: 'a function result under example does not exempt a sibling literal',
        code:
          "const cfg = { example: build('x'), apiKey: '" +
          SK +
          "4eC39HqLyjWDarjtT1zdp7dc' };",
        errors: [{ messageId: 'useEnvironmentVariable', suggestions: 2 }],
      },
      {
        name: 'a literal in a call argument that is not .example() is reported',
        code:
          "const v = Joi.string().default('" +
          SK +
          "4eC39HqLyjWDarjtT1zdp7dc');",
        errors: [{ messageId: 'useEnvironmentVariable', suggestions: 2 }],
      },
    ],
  },
);
