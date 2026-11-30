/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * A handler attached AFTER the pipe statement. `.pipe(dest)` returns `dest`, so
 * `const s = a.pipe(b)` makes `s` the same stream as `b`: a listener on `s`, a
 * `return s`, or a manual forward of the source's error into `s` all reach it.
 * A listener on one end of a pipe does not cover the other end.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import { requireStreamErrorHandler } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});

const reports = [{ messageId: 'unhandledStreamError' as const }];

describe('require-stream-error-handler — handler after the pipe', () => {
  ruleTester.run('handler-after-the-pipe', requireStreamErrorHandler, {
    valid: [
      {
        name: 'the source error is forwarded from a function-expression listener',
        code: `
          const fs = require('fs');
          function load(decipher) {
            const plain = decipher.pipe(fs.createWriteStream('/tmp/x'));
            decipher.on('error', function (e) { plain.destroy(e); });
          }
        `,
      },
      {
        name: 'the pipe result is bound and listened to: it is the destination',
        code: `
          const fs = require('fs');
          function copy(src, onError) {
            const out = fs.createWriteStream('/tmp/out');
            const piped = src.pipe(out);
            piped.on('error', onError);
          }
        `,
      },
      {
        name: 'a template-literal event name is the same listener',
        code: `
          const fs = require('fs');
          function copy(src, onError) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            out.on(\`error\`, onError);
          }
        `,
      },
      {
        name: 'an inline destination bound to a name, listened to by that name',
        code: `
          import { PassThrough } from 'stream';
          function tee(src, onError) {
            const piped = src.pipe(new PassThrough());
            piped.once('error', onError);
          }
        `,
      },
      {
        // @source Countly api/utils/cursorStream.js:27
        // @found adoption scan 2026-11-30
        name: 'FP: the pipe result is returned, and the source error is forwarded manually',
        code: `
          const { Transform } = require('stream');
          function cursorStream(cursor, transform) {
            const readable = cursor.stream();
            const transformed = readable.pipe(new Transform({ transform }));
            readable.on('error', err => transformed.emit('error', err));
            return transformed;
          }
        `,
      },
      {
        name: 'a pipe returned from an arrow assigned inside a callback is handed to its caller',
        code: `
          const fs = require('fs');
          function setup(use, src) {
            use(function () {
              const make = () => src.pipe(fs.createWriteStream('/tmp/out'));
              return make;
            });
          }
        `,
      },
      {
        name: 'a pipe returned from a block-bodied arrow assigned inside a callback is handed to its caller',
        code: `
          const fs = require('fs');
          function setup(use, src) {
            use(function () {
              const make = () => { return src.pipe(fs.createWriteStream('/tmp/out')); };
              return make;
            });
          }
        `,
      },
      {
        name: 'the source error is forwarded into the destination binding by emit',
        code: `
          const { Transform } = require('stream');
          function copy(readable) {
            const out = readable.pipe(new Transform());
            readable.on('error', err => out.emit('error', err));
          }
        `,
      },
      {
        name: 'one forwarding reference among unrelated ones covers the destination',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            out.end();
            src.once('error', (e) => { out.destroy(e); });
          }
        `,
      },
      {
        name: 'the source error is forwarded into the destination binding',
        code: `
          const fs = require('fs');
          function load(decipher) {
            const plain = decipher.pipe(fs.createWriteStream('/tmp/x'));
            decipher.on('error', (e) => plain.destroy(e));
          }
        `,
      },
      {
        // @source mikrotik-manager backend/src/services/platformBackup/format.ts:145
        // @found adoption scan 2026-11-30
        name: 'FP: the pipe result is handed to a call inside an options object',
        code: `
          const zlib = require('zlib');
          const readline = require('readline');
          function lines(decipher) {
            const plain = decipher.pipe(zlib.createGunzip());
            return readline.createInterface({ input: plain, ...{}, crlf: 1, [k]: other });
          }
        `,
      },
      {
        name: "an unbound name beside the pipe result in a call does not hide the result's hand-off",
        code: `
          function lines(decipher) {
            const plain = decipher.pipe(new (require('stream').PassThrough)());
            make({ input: unknownGlobal, plain });
            handoff(unknownGlobal);
          }
        `,
      },
    ],
    invalid: [
      {
        name: 'a forward from a callback stored in a variable is not registered as a listener',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            const forward = (e) => out.destroy(e);
          }
        `,
        errors: reports,
      },
      {
        name: 'a callback in the third argument of a listener call is not the listener',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('error', 1, () => out.destroy());
          }
        `,
        errors: reports,
      },
      {
        name: 'a callback passed to a bare function named like an event call is not a listener',
        code: `
          const fs = require('fs');
          function copy(src, on) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            on('error', () => out.destroy());
          }
        `,
        errors: reports,
      },
      {
        name: 'a callback registered with off() does not forward errors',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.off('error', () => out.destroy());
          }
        `,
        errors: reports,
      },
      {
        name: 'a forward from a non-error listener is not an error forward',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('data', () => out.destroy());
          }
        `,
        errors: reports,
      },
      {
        name: 'a forward outside any listener is not an error forward',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            out.destroy();
          }
        `,
        errors: reports,
      },
      {
        name: 'a method other than destroy or emit is not an error forward',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('error', () => out.end());
            const w = out.write;
          }
        `,
        errors: reports,
      },
      {
        name: 'a callback that is not a listener argument does not count',
        code: `
          const fs = require('fs');
          function copy(src, run) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            run(() => out.destroy());
          }
        `,
        errors: reports,
      },
      {
        name: 'a listener callback registered with a non-literal event does not count',
        code: `
          const fs = require('fs');
          function copy(src, evt) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on(evt, () => out.destroy());
          }
        `,
        errors: reports,
      },
      {
        name: 'the destination is listened to, but the inline source is not',
        code: `
          const fs = require('fs');
          function copy(res, onError) {
            const piped = fs.createReadStream('/tmp/in').pipe(res);
            piped.on('error', onError);
          }
        `,
        errors: reports,
      },
      {
        name: 'a handler on the source does not cover an inline destination that is never listened to',
        code: `
          const fs = require('fs');
          function copy(src, onError) {
            const piped = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('error', onError);
          }
        `,
        errors: reports,
      },
      {
        name: 'a binding with the same name in another function does not cover this one',
        code: `
          const fs = require('fs');
          function a(src, onError) {
            const piped = src.pipe(fs.createWriteStream('/tmp/out'));
          }
          function b(src, onError) {
            const piped = src.pipe(fs.createWriteStream('/tmp/out2'));
            piped.on('error', onError);
          }
        `,
        errors: reports,
      },
      {
        name: 'a non-error emit inside an error listener is not an error forward',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('error', e => out.emit('data', e));
          }
        `,
        errors: reports,
      },
      {
        name: 'a destroy reference that is never called is not an error forward',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('error', e => { out.destroy; });
          }
        `,
        errors: reports,
      },
      {
        name: 'one forwarding reference among unrelated ones still covers, a lone unrelated one does not',
        code: `
          const fs = require('fs');
          function copy(src) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            out.on('finish', () => {});
            src.on('error', e => out.end(e));
          }
        `,
        errors: reports,
      },
      {
        name: 'a destroy method handed to another call is not an error forward',
        code: `
          const fs = require('fs');
          function copy(src, log) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('error', e => { log(out.destroy); });
          }
        `,
        errors: reports,
      },
      {
        name: 'a destroy method read off the alias and invoked through call() is not an error forward',
        code: `
          const fs = require('fs');
          function copy(src, log) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('error', e => { out.destroy.call(null, e); });
          }
        `,
        errors: reports,
      },
      {
        name: 'a property read on the alias is not an error forward',
        code: `
          const fs = require('fs');
          function copy(src, log) {
            const out = src.pipe(fs.createWriteStream('/tmp/out'));
            src.on('error', e => { log(out.writable); });
          }
        `,
        errors: reports,
      },
      {
        name: 'a handled source piped as a bare statement still leaves the destination unhandled',
        code: `
          const fs = require('fs');
          function copy(from, to) {
            const src = fs.createReadStream(from);
            src.on('error', () => {});
            src.pipe(fs.createWriteStream(to));
          }
        `,
        errors: reports,
      },
      {
        // @source Countly api/utils/countlyFs.js:815 (saveFile), :872 (saveStream)
        name: 'real bug: bare is.pipe(os) with no handler on either end',
        code: `
          const fs = require('fs');
          function saveFile(source, dest, callback) {
            var is = fs.createReadStream(source);
            var os = fs.createWriteStream(dest);
            is.pipe(os);
            os.on('finish', function () { callback(); });
          }
        `,
        errors: reports,
      },
      {
        // @source mikrotik-manager backend/src/routes/platformBackup.ts:53
        name: 'real bug: createReadStream(file).pipe(res) with no handler',
        code: `
          import fs from 'node:fs';
          export function download(file, res) {
            fs.createReadStream(file).pipe(res);
          }
        `,
        errors: reports,
      },
    ],
  });
});
