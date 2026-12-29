/**
 * CWE-22 — `res.sendFile` and `res.download` with a request value in the path.
 *
 * Express confines the path to the `root` option: `download` hands `root` on to
 * `sendFile` unresolved in v5 and late v4, and in older v4 resolves the path
 * before `sendFile` joins it under `root`.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { detectNonLiteralFsFilename } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const P = `import path from 'path';\n`;
const handler = (body: string) =>
  `${P}app.get('/f', (req, res) => { ${body} });`;
const error = { messageId: 'fsPathTraversal' as const };

describe('detect-non-literal-fs-filename — response file sends', () => {
  ruleTester.run('detect-non-literal-fs-filename', detectNonLiteralFsFilename, {
    valid: [
      {
        name: 'sendFile with the root option is confined by Express',
        code: handler(
          `res.sendFile(req.query.f, { root: path.join(__dirname, 'files') });`,
        ),
      },
      {
        name: 'download with the root option after the filename',
        code: handler(
          `res.download(req.query.f, 'a.txt', { root: __dirname });`,
        ),
      },
      {
        name: 'download with the root option in the filename position',
        code: handler(`res.download(req.query.f, { 'root': __dirname });`),
      },
      {
        name: 'a root option written as a computed string key',
        code: handler(`res.sendFile(req.query.f, { ['root']: __dirname });`),
      },
      {
        name: 'a root option held in a const',
        code: handler(
          `const options = { root: __dirname }; res.sendFile(req.query.f, options);`,
        ),
      },
      {
        name: 'path.basename strips the directories',
        code: handler(
          `res.sendFile(path.join(__dirname, path.basename(req.query.f)));`,
        ),
      },
      {
        name: 'a constant path',
        code: handler(
          `res.sendFile(path.join(__dirname, 'index.html')); res.download('files/a.txt');`,
        ),
      },
      {
        name: 'an allowlisted value',
        code: handler(
          `const f = req.query.f; if (!OK.includes(f)) return; res.sendFile('/srv/' + f);`,
        ),
      },
      {
        name: 'sendFile on an imported object is not a response',
        code: `import mailer from './mailer';\nexport const h = (req) => mailer.sendFile(req.query.f);`,
      },
      {
        name: 'sendFile on a local object is not a response',
        code: handler(`const bot = createBot(); bot.sendFile(req.query.f);`),
      },
      {
        name: 'sendFile on a parameter that does not follow the request',
        code: `export const h = (client, req) => client.sendFile(req.query.f);`,
      },
      {
        name: 'sendFile on a parameter that follows something other than the request',
        code: `export const h = (chat, res) => res.sendFile(chat.query.f);`,
      },
      {
        name: 'a parameter after a destructured one',
        code: `export const h = ({ id }, res) => res.sendFile(req.query.f);`,
      },
      {
        name: 'a parameter with a default value',
        code: `export const h = (req, res = make()) => res.sendFile(req.query.f);`,
      },
      {
        name: 'a process value is not a request value',
        code: handler(`res.sendFile('/srv/' + process.argv[2]);`),
      },
      {
        name: 'requests are left to another rule when taintSources says so',
        options: [{ taintSources: ['process'] }],
        code: handler(`res.sendFile('/srv/' + req.query.f);`),
      },
      {
        name: 'sendFile on the result of a plain call',
        code: handler(`transport().sendFile(req.query.f);`),
      },
      {
        name: 'no path argument',
        code: handler(`res.sendFile();`),
      },
      {
        name: 'another response method',
        code: handler(
          `res.send(req.query.f); res['x' + y](req.query.f); send(req.query.f);`,
        ),
      },
    ],
    invalid: [
      {
        name: 'sendFile of a joined request value',
        code: handler(
          `res.sendFile(path.join(__dirname, 'files', req.query.f));`,
        ),
        errors: [error],
      },
      {
        name: 'download of a concatenated request value',
        code: handler(`res.download('files/' + req.query.f);`),
        errors: [error],
      },
      {
        name: 'the request value as the whole path',
        code: handler(`res.sendFile(req.query.f);`),
        errors: [error],
      },
      {
        name: 'a chained response through a const',
        code: handler(
          `const { f } = req.params; res.status(200).sendFile(\`/srv/\${f}\`);`,
        ),
        errors: [error],
      },
      {
        name: 'a computed key held in a variable named root is not the root option',
        code: handler(
          `const root = 'maxAge'; res.sendFile(req.query.f, { [root]: 1 });`,
        ),
        errors: [error],
      },
      {
        name: 'options without a root do not confine',
        code: handler(
          `res.sendFile(req.query.f, { maxAge: 1, ...extra }, done);`,
        ),
        errors: [error],
      },
      {
        name: 'a callback is not a root option',
        code: handler(
          `res.download(req.query.f, 'a.txt', (err) => next(err));`,
        ),
        errors: [error],
      },
      {
        name: 'an error handler with its own parameter names',
        code: `export function h(err, request, reply, next) { reply.sendFile('/srv/' + request.query.f); }`,
        errors: [error],
      },
    ],
  });
});
