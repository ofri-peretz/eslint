import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireUploadSizeLimit } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const ERR = [{ messageId: 'missingUploadLimit' as const }];

describe('require-upload-size-limit', () => {
  ruleTester.run('require-upload-size-limit', requireUploadSizeLimit, {
    valid: [
      {
        name: 'multer with limits.fileSize',
        code: `import multer from 'multer';
const upload = multer({ dest: 'tmp', limits: { fileSize: 1024 } });`,
      },
      {
        name: 'express-fileupload with limits.fileSize',
        code: `import fileUpload from 'express-fileupload';
app.use(fileUpload({ limits: { fileSize: 5 * 1024 * 1024 } }));`,
      },
      {
        name: 'busboy with limits.fileSize',
        code: `import busboy from 'busboy';
const bb = busboy({ headers: req.headers, limits: { fileSize: 1000 } });`,
      },
      {
        name: 'formidable with maxFileSize',
        code: `import formidable from 'formidable';
const form = formidable({ maxFileSize: 1000 });`,
      },
      {
        name: 'IncomingForm with maxFileSize',
        code: `import { IncomingForm } from 'formidable';
const form = new IncomingForm({ maxFileSize: 1000 });`,
      },
      {
        name: 'options held in a variable may carry the cap',
        code: `import multer from 'multer';
const upload = multer(options);`,
      },
      {
        name: 'a spread may carry the cap',
        code: `import multer from 'multer';
const upload = multer({ ...base, storage });`,
      },
      {
        name: 'a computed key may be the cap',
        code: `import formidable from 'formidable';
const form = formidable({ [key]: 1 });`,
      },
      {
        name: 'limits held in a variable may carry the size',
        code: `import multer from 'multer';
const upload = multer({ limits });`,
      },
      {
        name: 'a spread inside limits may carry the size',
        code: `import multer from 'multer';
const upload = multer({ limits: { ...base } });`,
      },
      {
        name: 'a function named multer that is not the package',
        code: `function multer() {}
multer();`,
      },
      {
        name: 'a package that is not an uploader',
        code: `import cors from 'cors';
cors();`,
      },
      {
        name: 'string-keyed cap',
        code: `import multer from 'multer';
multer({ 'limits': { 'fileSize': 10 } });`,
      },
    ],
    invalid: [
      {
        name: 'multer with no options',
        code: `import multer from 'multer';
const upload = multer();`,
        errors: ERR,
      },
      {
        name: 'multer with only a destination',
        code: `import multer from 'multer';
const upload = multer({ dest: 'uploads/' });`,
        errors: ERR,
      },
      {
        name: 'multer limits without fileSize',
        code: `import multer from 'multer';
const upload = multer({ limits: { files: 3 } });`,
        errors: ERR,
      },
      {
        name: 'multer through require',
        code: `const multer = require('multer');
const upload = multer({ storage });`,
        errors: ERR,
      },
      {
        name: 'multer under a renamed import',
        code: `import m from 'multer';
m({ dest: 'x' });`,
        errors: ERR,
      },
      {
        name: 'express-fileupload with no options',
        code: `import fileUpload from 'express-fileupload';
app.use(fileUpload());`,
        errors: ERR,
      },
      {
        name: 'express-fileupload with only abortOnLimit',
        code: `import fileUpload from 'express-fileupload';
app.use(fileUpload({ abortOnLimit: true }));`,
        errors: ERR,
      },
      {
        name: 'busboy with headers only',
        code: `import busboy from 'busboy';
const bb = busboy({ headers: req.headers });`,
        errors: ERR,
      },
      {
        name: 'busboy with limits that cap other things',
        code: `import busboy from 'busboy';
const bb = busboy({ headers: req.headers, limits: { files: 1 } });`,
        errors: ERR,
      },
      {
        name: 'formidable call with no options',
        code: `import formidable from 'formidable';
const form = formidable();`,
        errors: ERR,
      },
      {
        name: 'formidable call with other options',
        code: `import formidable from 'formidable';
const form = formidable({ uploadDir: '/tmp' });`,
        errors: ERR,
      },
      {
        name: 'IncomingForm constructed with no options',
        code: `import { IncomingForm } from 'formidable';
const form = new IncomingForm();`,
        errors: ERR,
      },
      {
        name: 'Formidable constructed through the module',
        code: `import * as formidable from 'formidable';
const form = new formidable.Formidable({});`,
        errors: ERR,
      },
      {
        name: 'named formidable export',
        code: `import { formidable } from 'formidable';
formidable({});`,
        errors: ERR,
      },
      {
        name: 'required formidable constructor',
        code: `const { IncomingForm } = require('formidable');
new IncomingForm({ keepExtensions: true });`,
        errors: ERR,
      },
    ],
  });
});
