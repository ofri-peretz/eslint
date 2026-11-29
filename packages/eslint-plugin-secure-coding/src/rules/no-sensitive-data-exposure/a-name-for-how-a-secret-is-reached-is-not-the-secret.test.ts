/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Log lines from the archestra and mcphub adoption scans that name a secret
 * and carry something else, reduced from the file each was found in. After
 * the handle/count descriptors, five shapes remained:
 *
 * - the name ends in how a secret is reached or measured: `tokenEndpoint`,
 *   `tokenEndpointAuthMethod`, `originalTokenEstimate`, `apiKeySource`,
 *   `tokenInjectionMode`;
 * - the value lists field NAMES: `Object.keys(tokenData)`;
 * - the message prefix is a `Class.method:` code location, whose method is
 *   called `setPassword` or `getByToken`;
 * - the receiver is named for a secret but the property read says what it is:
 *   `secretResult.error`, `token.clientId`;
 * - the value is itself a name (`{ secret: name }`), or a page token.
 *
 * The invalid cases are the neighbours that stay reported.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSensitiveDataExposure } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const exposure = [{ messageId: 'sensitiveDataExposure' as const }];

describe('no-sensitive-data-exposure: a name for how a secret is reached', () => {
  ruleTester.run('descriptors and value shapes', noSensitiveDataExposure, {
    valid: [
      {
        name: 'archestra oauth.ts: the token endpoint URL',
        code: 'logger.info({ discoveredTokenEndpoint: metadata.token_endpoint, tokenEndpoint }, "discovered");',
      },
      {
        name: 'archestra oauth.ts: the registered auth method',
        code: 'logger.info({ tokenEndpointAuthMethod: result?.token_endpoint_auth_method }, "registered");',
      },
      {
        name: 'archestra compact-messages.ts: an LLM token estimate',
        code: 'logger.info({ contextId, originalTokenEstimate, compactedTokenEstimate }, "compacted");',
      },
      {
        name: 'archestra llm-client.ts: where the key came from',
        code: 'logger.info({ provider, apiKeySource }, "resolved");',
      },
      {
        name: 'archestra broker.ts: a setting in an error message',
        code: "throw new Error(`mode '${config.tokenInjectionMode}' is not supported`);",
      },
      {
        name: 'archestra oauth.ts: the field names of a token response',
        code: 'logger.info({ tokenDataKeys: Object.keys(tokenData) }, "stored");',
      },
      {
        name: 'archestra identity-provider.ee.ts: field names, or nothing',
        code: 'logger.info({ tokenKeys: token ? Object.keys(token) : [] }, "received");',
      },
      {
        name: 'archestra account.ts: a Class.method location prefix',
        code: 'logger.debug({ userId }, "AccountModel.setPassword: completed");',
      },
      {
        name: 'archestra session.ts: another Class.method location prefix',
        code: 'logger.debug({ found: !!session }, "SessionModel.getByToken: completed");',
      },
      {
        name: 'archestra mcp-client.ts: the error of a secret lookup',
        code: 'throw new Error(`Secret resolution failed: ${secretResult.error}`);',
      },
      {
        name: 'mcphub migration.ts: the client id of a token record',
        code: 'logger.log(`  - Created OAuth token for client: ${token.clientId}`);',
      },
      {
        name: "archestra image-prepuller.ee.ts: the secret key holds the secret's name",
        code: 'logger.warn({ err: error, secret: name, namespace }, "failed");',
      },
      {
        name: 'archestra jira-connector.ts: a pagination cursor',
        code: 'this.log.debug({ batchIndex, nextPageToken }, "Fetching cloud batch");',
      },
      {
        name: 'archestra llm-client.ts: whether the key is optional',
        code: 'logger.info({ provider, isApiKeyOptional }, "resolved");',
      },
      {
        name: 'archestra session-token.ts: which kind of token was preferred',
        code: 'logger.info({ userId, tokenPreference }, "resolved");',
      },
      {
        name: 'whether an api key is enabled',
        code: 'logger.info({ provider, apiKeyEnabled }, "resolved");',
      },
      {
        name: 'field names, or an empty object, either way round',
        code: 'logger.info({ tokenKeys: token ? {} : Object.keys(token) }, "received");',
      },
      {
        name: 'field names, or null',
        code: 'logger.info({ tokenKeys: token ? Object.keys(token) : null }, "received");',
      },
      {
        name: 'a snake_case and a kebab-case key naming an endpoint or an estimate',
        code: 'logger.info({ token_endpoint: url, "token-estimate": count, apiKey2Source: origin }, "x");',
      },
      {
        name: 'a key that calls it the secret, holding a name read off a record',
        code: 'logger.warn({ secret: record.name, token: record.id }, "failed");',
      },
    ],
    invalid: [
      {
        name: 'the token itself still reports',
        code: 'logger.info({ token }, "issued");',
        errors: exposure,
      },
      {
        name: 'an endpoint credential held in the secret still reports',
        code: 'logger.info({ endpointSecret }, "configured");',
        errors: exposure,
      },
      {
        name: 'a label with a value after a Class.method prefix still reports',
        code: 'logger.info("AccountModel.setPassword: password: hunter2");',
        errors: exposure,
      },
      {
        name: 'a dotted label that is not a method call still reports',
        code: 'logger.info("config.password: hunter2");',
        errors: exposure,
      },
      {
        name: 'the value of a secret object read through its property still reports',
        code: 'logger.info(`token is ${secretResult.value}`);',
        errors: exposure,
      },
      {
        name: 'the generated password is still reported',
        code: 'console.log(`New password: ${generatedPassword}`);',
        errors: exposure,
      },
      {
        name: 'the secret under a key that calls it the secret still reports',
        code: 'logger.warn({ secret: secretValue }, "failed");',
        errors: exposure,
      },
      {
        name: 'a ternary whose consequent is the token still reports',
        code: 'logger.info({ token: flag ? token : [] }, "x");',
        errors: exposure,
      },
      {
        name: 'a ternary whose alternate is the token still reports',
        code: 'logger.info({ token: flag ? [] : token }, "x");',
        errors: exposure,
      },
      {
        name: 'a ternary of two non-static, non-fact values still reports',
        code: 'logger.info({ token: flag ? { a: token } : [] }, "x");',
        errors: exposure,
      },
      {
        name: 'Object.values of a secret object still reports',
        code: 'logger.info({ tokenData: Object.values(tokenData) }, "x");',
        errors: exposure,
      },
      {
        name: 'keys() of something that is not Object still reports',
        code: 'logger.info({ tokenKeys: tokens.keys(token) }, "x");',
        errors: exposure,
      },
      {
        name: 'a local Object that shadows the global still reports',
        code: 'const Object = { keys: (x: string) => x }; logger.info({ tokenKeys: Object.keys(token) }, "x");',
        errors: exposure,
      },
      {
        name: 'a secret key whose value is a property that is not a descriptor still reports',
        code: 'logger.warn({ secret: record.value }, "failed");',
        errors: exposure,
      },
      {
        name: 'a secret key whose value is a computed read still reports',
        code: 'logger.warn({ secret: store[key] }, "failed");',
        errors: exposure,
      },
    ],
  });
});
