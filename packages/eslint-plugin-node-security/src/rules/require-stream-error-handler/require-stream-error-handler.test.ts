/**
 * @fileoverview Tests for require-stream-error-handler (CWE-248)
 *
 * The two `invalid` cases are the labelled corpus fixtures at
 * benchmarks/corpus/CWE-248/vulnerable/, and the first two `valid` cases are
 * their safe counterparts at benchmarks/corpus/CWE-248/safe/. Before this rule
 * existed, all four were "detected" by
 * node-security/detect-non-literal-fs-filename firing on the non-literal path
 * in each — 2 true positives and 2 false positives from a rule that has nothing
 * to do with stream lifetimes. Inverting that rule to a taint model correctly
 * removed all four, which is why CWE-248 needed a rule that actually reads the
 * thing the fixtures are about.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { requireStreamErrorHandler } from './index';

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

ruleTester.run('require-stream-error-handler', requireStreamErrorHandler, {
  valid: [
    // A callee that is neither an identifier nor a member names no stream
    // factory — there is nothing to recognise.
    {
      name: 'a callee that is neither an identifier nor a member names no stream',
      code: "const s = (mk())('p'); s.pipe(res);",
    },
    // benchmarks/corpus/CWE-248/safe/pipe-with-error-listener.js — named, and
    // the name carries an 'error' listener.
    {
      name: 'a named stream with an error listener may be piped',
      code: `
      function download(req, res) {
        const stream = fs.createReadStream('./uploads/' + req.params.id);
        stream.on('error', () => {
          if (!res.headersSent) res.status(404).end();
        });
        stream.pipe(res);
      }
    `,
    },
    // benchmarks/corpus/CWE-248/safe/pipeline-promises.js — pipeline() destroys
    // every stream and rejects. This is the fix the rule recommends, so
    // reporting it would be reporting the mitigation.
    {
      name: 'await pipeline() wrapped in try/catch destroys every stream and rejects — the fix this rule recommends, so reporting it would report the mitigation (CWE-248/pipeline-promises)',
      code: `
      async function download(req, res) {
        try {
          await pipeline(fs.createReadStream('./uploads/' + req.params.id), res);
        } catch {
          if (!res.headersSent) res.status(404).end();
        }
      }
    `,
    },
    // The listener may be registered after the pipe: the file is judged whole,
    // so statement order is not the criterion.
    {
      name: 'an error listener attached after the pipe still handles the stream',
      code: `
      const s = fs.createWriteStream('/tmp/out');
      s.pipe(next);
      s.on('error', log);
    `,
    },
    // `once` and `addListener` register the same handler.
    {
      name: 'a stream with a once error listener before pipe is not reported',
      code: "const s = fs.createReadStream(p); s.once('error', log); s.pipe(res);",
    },
    {
      name: 'a stream with an addListener error listener before pipe is not reported',
      code: "const s = fs.createReadStream(p); s.addListener('error', log); s.pipe(res);",
    },
    // Test files are exempt by default.
    {
      name: 'a stream whose path is not request-derived',
      code: 'fs.createReadStream(p).pipe(res);',
      filename: '/proj/stream.test.ts',
    },
    // …and setting the option to its default value changes nothing. Paired
    // with the `allowInTests: false` case below, which reports on this exact
    // source and filename: that pair is what proves the option decides
    // something rather than merely being read.
    {
      name: 'allowInTests silences an unhandled pipe in a test file',
      code: 'fs.createReadStream(p).pipe(res);',
      filename: '/proj/stream.test.ts',
      options: [{ allowInTests: true }],
    },
    // A non-test filename with the exemption turned off still needs a real
    // finding to report — the option does not report by itself.
    {
      name: 'allowInTests false does not report a handled stream by itself',
      code: "const s = fs.createReadStream(p); s.on('error', log); s.pipe(res);",
      filename: '/proj/stream.spec.ts',
      options: [{ allowInTests: false }],
    },
    // A destructured constructor is a bare identifier callee, and a handled
    // name is still handled however the constructor was imported.
    {
      name: 'a destructured createReadStream with an error listener is handled',
      code: "const s = createReadStream(p); s.on('error', log); s.pipe(res);",
    },
    // A bare identifier with no visible binding: the handler may be attached in
    // another module. Unproven is not unhandled.
    {
      name: 'two bare names with no visible binding are not provably unhandled',
      code: 'incoming.pipe(outgoing);',
    },
    // A name bound to something that is not a stream constructor.
    {
      name: 'a stream returned by an unknown factory is not provably a stream constructor',
      code: 'const s = getStream(); s.pipe(res);',
    },
    // A computed callee names no method statically, so it constructs nothing
    // this rule can identify.
    {
      name: 'a stream built by a computed factory call is not provably a stream constructor',
      code: 'const s = factories[kind](p); s.pipe(res);',
    },
    // A property access is neither an inline construction nor a name this file
    // binds, so there is nothing to attribute a missing listener to.
    {
      name: 'a stream read off a property is not constructed in this file',
      code: 'this.request.pipe(res);',
    },
    // Not a pipe at all.
    {
      name: 'a stream method other than pipe is not judged',
      code: 'fs.createReadStream(p).setEncoding("utf8");',
    },
    // A computed or non-member callee is not `.pipe`.
    {
      name: 'a bare pipe() function is not the stream method',
      code: 'pipe(fs.createReadStream(p));',
    },
    {
      name: 'a computed method call is not provably .pipe()',
      code: 'obj[fn](fs.createReadStream(p));',
    },
    // `.pipe()` with no destination argument, and with a spread.
    {
      name: 'a pipe call with no destination has nothing to judge',
      code: 'const s = getStream(); s.pipe();',
    },
    {
      name: 'a spread pipe argument names no single destination to judge',
      code: 'const s = getStream(); s.pipe(...targets);',
    },
    // An 'error' listener on a non-identifier receiver is not attributable to a
    // name, and must not throw.
    {
      name: 'an error listener on an unnamed receiver is attributed to no stream',
      code: "getStream().on('error', log);",
    },
    // A listener call with no arguments at all.
    {
      name: 'an on() call with no arguments registers no listener and is not judged',
      code: 'const s = getStream(); s.on();',
    },
  ],

  invalid: [
    // benchmarks/corpus/CWE-248/vulnerable/pipe-no-error-listener.js
    // The source is constructed inline, so no 'error' listener can ever have
    // been attached to it. A missing file emits 'error' and exits the process.
    {
      name: 'a stream from a request-derived path piped with no error handler',
      code: `
        function download(req, res) {
          const filePath = './uploads/' + req.params.id;
          fs.createReadStream(filePath).pipe(res);
        }
      `,
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    // benchmarks/corpus/CWE-248/vulnerable/multipart-pipe-no-handler.js
    // Here it is the DESTINATION that is constructed inline — the write stream
    // has no name either, and a disk error on it is equally fatal.
    {
      name: 'a write stream constructed inline as the pipe destination has no listener',
      code: `
        function upload(req, res) {
          const busboy = Busboy({ headers: req.headers });
          busboy.on('file', (name, file) => {
            file.pipe(fs.createWriteStream('./tmp/' + name));
          });
          req.pipe(busboy);
        }
      `,
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    // Named, resolvable, and never handled anywhere in the file. This is the
    // case that makes the first `valid` fixture pass for the RIGHT reason: drop
    // the listener from it and it lands here.
    {
      name: 'a named stream that is never handled anywhere in the file',
      code: `
        const stream = fs.createReadStream('/etc/hosts');
        stream.pipe(res);
      `,
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    // A listener for a DIFFERENT event is not an error handler. Registering
    // 'close' is the commonest way to look handled while still crashing.
    {
      name: 'a listener for a different event is not an error handler',
      code: "const s = fs.createReadStream(p); s.on('close', log); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    // A compression stream constructed inline is the same fact.
    {
      name: 'piping into a gzip stream without an error handler is reported',
      code: 'input.pipe(zlib.createGzip());',
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    // `allowInTests: false` — the option the ledger flagged as never set by any
    // test, so its early-return branch shipped unexecuted. Byte-identical to
    // the exempt valid case above except for the option, and the verdict flips.
    // A test suite that pipes without an error listener really does crash the
    // runner, so this is a setting someone would reach for.
    {
      name: 'allowInTests: false judges a test file like any other',
      code: 'fs.createReadStream(p).pipe(res);',
      filename: '/proj/stream.test.ts',
      options: [{ allowInTests: false }],
      errors: [{ messageId: 'unhandledStreamError' }],
    },
  ],
});

ruleTester.run('mutation-guided edges', requireStreamErrorHandler, {
  valid: [
    {
      name: 'a call that is not a stream factory is not judged when piped',
      code: 'getUpload(id).pipe(res);',
    },
    {
      name: 'a declarator with no initializer binds no stream',
      code: "let s; s = fs.createReadStream(p); s.on('error', h); s.pipe(res);",
    },
    {
      name: 'a local class named like a stream class constructs no stream',
      code: 'class Transform {} const t = new Transform(); t.pipe(res);',
    },
    {
      name: 'a Transform imported from a non-stream module is not a node stream',
      code: "import { Transform } from './geometry'; const t = new Transform(); t.pipe(res);",
    },
    {
      name: 'a stream handed to a member-call helper may get its listener there',
      code: 'const out = fs.createWriteStream(p); errors.attach(out); req.pipe(out);',
    },
  ],
  invalid: [
    {
      name: 'a pipe destination is not escaped by being the argument of .pipe() itself',
      code: 'const out = fs.createWriteStream(p); req.pipe(out);',
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a destructured stream factory constructs the same unhandled stream',
      code: "import { createReadStream } from 'node:fs'; createReadStream(p).pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
  ],
});

ruleTester.run('in-memory PassThrough source', requireStreamErrorHandler, {
  valid: [
    {
      name: 'an ended PassThrough is an in-memory source that cannot fail',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough(); s.end(buf); s.pipe(res);",
    },
    {
      name: 'an ended PassThrough whose pipe is returned',
      code: "import { PassThrough } from 'node:stream'; function f(buf) { const s = new PassThrough(); s.end(buf); return s.pipe(z); }",
    },
  ],
  invalid: [
    {
      name: 'a PassThrough never ended is fed by something else',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough(); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a PassThrough written to and ended can fail on a late write',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough(); s.write(a); s.end(b); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a PassThrough ended twice',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough(); s.end(a); s.end(b); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a PassThrough ended later by a callback',
      code: 'import { PassThrough } from \'node:stream\'; const s = new PassThrough(); db.on("row", (r) => s.end(r)); s.pipe(res);',
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a PassThrough ended only on one branch',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough(); if (buf) s.end(buf); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a PassThrough that another source pipes into',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough(); s.end(a); req.pipe(s); s.pipe(res);",
      errors: [
        { messageId: 'unhandledStreamError' },
        { messageId: 'unhandledStreamError' },
      ],
    },
    {
      name: 'a PassThrough with options',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough({ signal }); s.end(buf); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a PassThrough also read by a data listener',
      code: 'import { PassThrough } from \'node:stream\'; const s = new PassThrough(); s.on("data", log); s.end(buf); s.pipe(res);',
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a same-named stream assigned after its declaration',
      code: "const fs = require('fs'); function a() { const s = fs.createReadStream(p); s.on('error', log); s.pipe(z); } function b() { let s; s = fs.createReadStream(q); s.pipe(res); }",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a same-named stream chosen by a conditional',
      code: "const fs = require('fs'); function a() { const s = fs.createReadStream(p); s.on('error', log); s.pipe(z); } function b() { const s = c ? fs.createReadStream(q) : fs.createReadStream(r); s.pipe(res); }",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a same-named stream built by an unknown class',
      code: "const fs = require('fs'); function a() { const s = fs.createReadStream(p); s.on('error', log); s.pipe(z); } function b() { const s = new UploadStream(); s.end(buf); s.pipe(res); }",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a PassThrough handed out by an arrow function',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough(); s.end(buf); (() => s)(); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'a PassThrough whose method is read but not called',
      code: "import { PassThrough } from 'node:stream'; const s = new PassThrough(); s.end(buf); keep(s.end); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
    {
      name: 'an ended Transform can still fail in its transform',
      code: "import { Transform } from 'node:stream'; const s = new Transform(); s.end(buf); s.pipe(res);",
      errors: [{ messageId: 'unhandledStreamError' }],
    },
  ],
});
