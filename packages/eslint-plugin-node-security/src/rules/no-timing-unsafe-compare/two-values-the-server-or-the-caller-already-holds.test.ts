/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Three comparisons the adoption scans reported that no attacker can time,
 * each reduced from the file it was found in (archestra `azure-ingress.ts`,
 * `chatops-jira-webhook.ts`, bookorbit `plugin-update.service.ts`).
 *
 * - A string transform of a request value is the caller's value: both sides of
 *   `bearer !== apiKey` came from the request headers.
 * - An entry read from a `Map`/`WeakMap` this file creates is what the server
 *   stored; the request only chose the key.
 * - A function of server-held arguments only is server-held: `sha256(body)` of
 *   bytes the server fetched.
 *
 * The invalid cases keep the neighbouring real defect reported: a request value
 * against a configured secret is still a timing oracle.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import * as parser from '@typescript-eslint/parser';
import { noTimingUnsafeCompare } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
  },
});

describe('no-timing-unsafe-compare: values nobody is timing', () => {
  ruleTester.run('held or supplied by the same side', noTimingUnsafeCompare, {
    valid: [
      {
        name: 'a request header against a trimmed copy of another request header',
        code: `export function check(request: any) {
  const apiKey = request.raw.headers['api-key'];
  const authorization = request.raw.headers.authorization;
  const bearer = authorization?.replace(/^Bearer\\s+/i, '');
  if (authorization !== undefined && bearer !== apiKey) {
    throw new Error('Conflicting authentication headers');
  }
}`,
      },
      {
        name: 'two stored secrets, one read back through a WeakMap this file creates',
        code: `const authenticatedConfigs = new WeakMap<object, any>();
async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const authenticated = authenticatedConfigs.get(request);
  if (!authenticated || config.webhookSecret !== authenticated.webhookSecret) {
    throw new Error('configuration changed');
  }
}`,
      },
      {
        name: 'a digest of bytes the server fetched against the manifest digest',
        code: `declare function sha256(input: string): string;
declare function fetchBounded(url: string): Promise<{ body: string }>;
declare function readState(type: string): Promise<{ manifest: any }>;
export async function candidate(plugin: any) {
  const stored = await readState(plugin.type);
  const manifest = stored.manifest;
  const response = await fetchBounded(manifest.sourceUrl);
  const source = response.body;
  const digest = sha256(source);
  if (digest !== manifest.sha256) throw new Error('digest mismatch');
}`,
      },
      {
        name: 'the same lookup through a Map, not only a WeakMap',
        code: `const sessions = new Map<string, any>();
async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const authenticated = sessions.get(request.params.id);
  if (config.webhookSecret !== authenticated.webhookSecret) throw new Error('changed');
}`,
      },
      {
        name: 'a call with no arguments reads nothing from the request',
        code: `declare function currentSecret(): string;
async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const own = currentSecret();
  if (config.webhookSecret !== own) throw new Error('changed');
}`,
      },
    ],
    invalid: [
      {
        name: 'a request header against a configured secret still reports',
        code: `export function check(request: any, metricsSecret: string) {
  const token = request.headers.authorization;
  if (token !== metricsSecret) throw new Error('no');
}`,
        errors: 1,
      },
      {
        name: 'a trimmed request header against a configured secret still reports',
        code: `export function check(request: any, metricsSecret: string) {
  const token = request.headers.authorization.replace(/^Bearer /, '');
  if (token !== metricsSecret) throw new Error('no');
}`,
        errors: 1,
      },
      {
        name: 'a request token against an entry the request only selected still reports',
        code: `const table = new Map<string, any>();
export function check(req: any) {
  const held = table.get(req.params.id);
  return req.body.token === held.token;
}`,
        errors: 1,
      },
      {
        name: 'a method that is not get on a Map does not hold the entry',
        code: `const table = new Map<string, any>();
async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const supplied = table.fetch(request);
  if (config.webhookSecret !== supplied.webhookSecret) throw new Error('changed');
}`,
        errors: 1,
      },
      {
        name: 'a get on a class that is not a Map does not hold the entry',
        code: `class Registry { get(request: any): any { return request.body; } }
const table = new Registry();
async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const supplied = table.get(request);
  if (config.webhookSecret !== supplied.webhookSecret) throw new Error('changed');
}`,
        errors: 1,
      },
      {
        name: 'a get on a member of the request is not a file-local table',
        code: `async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const supplied = request.cache.get('a');
  if (config.webhookSecret !== supplied.webhookSecret) throw new Error('changed');
}`,
        errors: 1,
      },
      {
        name: 'a digest of a request value is not held, whatever the function',
        code: `declare function sha256(input: string): string;
async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const supplied = sha256(request.headers['x-signature']);
  if (config.webhookSecret !== supplied) throw new Error('bad');
}`,
        errors: 1,
      },
      {
        name: 'one held argument and one request argument is not held',
        code: `declare function combine(a: string, b: string): string;
async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const supplied = combine(config.salt, request.headers['x-signature']);
  if (config.webhookSecret !== supplied) throw new Error('bad');
}`,
        errors: 1,
      },
      {
        name: 'a spread of request arguments is not held',
        code: `declare function sha256(...input: string[]): string;
async function loadConfig(): Promise<any> { return {}; }
export async function handler(request: any) {
  const config = await loadConfig();
  const supplied = sha256(...request.body.parts);
  if (config.webhookSecret !== supplied) throw new Error('bad');
}`,
        errors: 1,
      },
    ],
  });
});
