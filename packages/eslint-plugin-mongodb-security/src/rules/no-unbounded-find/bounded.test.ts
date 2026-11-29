/**
 * no-unbounded-find: reads the filter and the cursor consumer, not the name.
 *
 * Reduced from the HeyForm scan (36 findings: `find({ _id: { $in: ids } })` in
 * four services) and the Checkmate scan (`_id` id-list reads). A per-parent
 * lookup such as `find({ projectId })` stays reported on purpose: how many rows
 * a parent owns is a fact about the data, not the code, and the rule's contract
 * is the missing `limit()`.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnboundedFind } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const mongo = (code: string): string => `import 'mongoose';\n${code}`;
/** The one finding, its `.limit(100)` suggestion applied after `call`. */
const limitSuggestion = (call: string, pre = '', rest = '') => ({
  output: null,
  errors: [
    {
      messageId: 'unboundedFind' as const,
      suggestions: [
        {
          messageId: 'suggestionAddLimit' as const,
          output: mongo(`${pre}${call}.limit(100)${rest}`),
        },
      ],
    },
  ],
});

describe('no-unbounded-find bounded shapes', () => {
  ruleTester.run('no-unbounded-find', noUnboundedFind, {
    valid: [
      {
        name: 'HeyForm: an id list is bounded by the list',
        code: mongo(
          `class S { f(ids: string[]) { return this.formModel.find({ _id: { $in: ids } }); } }`,
        ),
      },
      {
        name: 'an id list with further narrowing keys',
        code: mongo(`User.find({ _id: { $in: ids }, active: true });`),
      },
      {
        name: '_id is unique: equality matches one document',
        code: mongo(`User.find({ _id: id });`),
      },
      {
        name: '$eq on _id',
        code: mongo(`User.find({ _id: { $eq: id } });`),
      },
      {
        name: 'the _id key spelled as a string literal',
        code: mongo(`User.find({ '_id': { $in: ids } });`),
      },
      {
        name: 'a string-literal operator key spells the same $in',
        code: mongo(`User.find({ _id: { '$in': ids } });`),
      },
      {
        name: 'a computed literal _id key spells the same key',
        code: mongo(`User.find({ ['_id']: { ['$in']: ids } });`),
      },
      {
        name: 'a spread BEFORE _id cannot overwrite it',
        code: mongo(`User.find({ ...conditions, _id: { $in: ids } });`),
      },
      {
        name: 'a Mongoose cursor streams one document at a time',
        code: mongo(`const c = User.find({ active: true }).cursor();`),
      },
      {
        name: 'a Mongoose stream',
        code: mongo(`User.find({ active: true }).lean().stream();`),
      },
      {
        name: 'eachAsync pages through the cursor',
        code: mongo(
          `await User.find({ active: true }).cursor().eachAsync(fn);`,
        ),
      },
      {
        name: 'a driver cursor read with forEach',
        code: mongo(`await db.collection('users').find({ a: 1 }).forEach(fn);`),
      },
      {
        name: 'a driver cursor read with next',
        code: mongo(`const doc = await User.find({ a: 1 }).next();`),
      },
      {
        name: 'for await iterates a cursor',
        code: mongo(
          `async function f() { for await (const u of User.find({ active: true })) { use(u); } }`,
        ),
      },
      {
        name: 'for await over a chained query',
        code: mongo(
          `async function f() { for await (const u of User.find({ active: true }).lean()) { use(u); } }`,
        ),
      },
    ],
    invalid: [
      {
        name: '$ne on _id bounds nothing',
        code: mongo(`User.find({ _id: { $ne: id } });`),
        ...limitSuggestion('User.find({ _id: { $ne: id } })', '', ';'),
      },
      {
        name: '$in next to another operator on _id is a range, not a list',
        code: mongo(`User.find({ _id: { $in: ids, $gt: last } });`),
        ...limitSuggestion(
          'User.find({ _id: { $in: ids, $gt: last } })',
          '',
          ';',
        ),
      },
      {
        name: 'a computed operator key is not read',
        code: mongo(`User.find({ _id: { [op]: ids } });`),
        ...limitSuggestion('User.find({ _id: { [op]: ids } })', '', ';'),
      },
      {
        name: 'a spread AFTER _id can overwrite it (HeyForm findByIds)',
        code: mongo(`User.find({ _id: { $in: ids }, ...conditions });`),
        ...limitSuggestion(
          'User.find({ _id: { $in: ids }, ...conditions })',
          '',
          ';',
        ),
      },
      {
        name: 'a spread as the operator object is not an operator list',
        code: mongo(`User.find({ _id: { ...ops } });`),
        ...limitSuggestion('User.find({ _id: { ...ops } })', '', ';'),
      },
      {
        name: '_id nested under $or is not a top-level bound',
        code: mongo(
          `User.find({ $or: [{ _id: { $in: ids } }, { owner: me }] });`,
        ),
        ...limitSuggestion(
          'User.find({ $or: [{ _id: { $in: ids } }, { owner: me }] })',
          '',
          ';',
        ),
      },
      {
        name: 'a computed _id key is not _id',
        code: mongo(`User.find({ [_id]: { $in: ids } });`),
        ...limitSuggestion('User.find({ [_id]: { $in: ids } })', '', ';'),
      },
      {
        name: 'a numeric key is not _id',
        code: mongo(`User.find({ 1: { $in: ids } });`),
        ...limitSuggestion('User.find({ 1: { $in: ids } })', '', ';'),
      },
      {
        name: 'a filter held in a variable is not read',
        code: mongo(`User.find(conditions);`),
        ...limitSuggestion('User.find(conditions)', '', ';'),
      },
      {
        name: 'await before for-await loads the whole result first',
        code: mongo(
          `async function f() { for await (const u of await User.find({ a: 1 })) { use(u); } }`,
        ),
        ...limitSuggestion(
          'User.find({ a: 1 })',
          'async function f() { for await (const u of await ',
          ') { use(u); } }',
        ),
      },
      {
        name: 'a plain for-of over the awaited result',
        code: mongo(
          `async function f() { for (const u of await User.find({ a: 1 })) { use(u); } }`,
        ),
        ...limitSuggestion(
          'User.find({ a: 1 })',
          'async function f() { for (const u of await ',
          ') { use(u); } }',
        ),
      },
      {
        name: 'a for await over something else is not the cursor',
        code: mongo(
          `async function f() { for await (const x of other) { await User.find({ a: x }); } }`,
        ),
        ...limitSuggestion(
          'User.find({ a: x })',
          'async function f() { for await (const x of other) { await ',
          '; } }',
        ),
      },
    ],
  });
});
