const { tag } = require('../../lib.cjs');

// How each package is imported and called, and which cap spelling is its own.
const PKG = {
  Multer: {
    head: "import multer from 'multer';",
    call: 'multer',
    own: 'limits',
    ctor: false,
  },
  Fileupload: {
    head: "import fileUpload from 'express-fileupload';",
    call: 'fileUpload',
    own: 'limits',
    ctor: false,
  },
  Busboy: {
    head: "import busboy from 'busboy';",
    call: 'busboy',
    own: 'limits',
    ctor: false,
  },
  Formidable: {
    head: "import formidable from 'formidable';",
    call: 'formidable',
    own: 'max',
    ctor: false,
  },
  IncomingForm: {
    head: "import { IncomingForm } from 'formidable';",
    call: 'IncomingForm',
    own: 'max',
    ctor: true,
  },
};

const LIMITS_CAP = '{ limits: { fileSize: 1024 } }';
const MAX_CAP = '{ maxFileSize: 1024 }';

const OPTS = {
  None: () => '',
  Empty: () => '{}',
  OtherKey: () => "{ dest: 'tmp' }",
  Cap: (own) => (own === 'limits' ? LIMITS_CAP : MAX_CAP),
  WrongCap: (own) => (own === 'limits' ? MAX_CAP : LIMITS_CAP),
  LimitsNoSize: () => '{ limits: { files: 3 } }',
  Spread: () => '{ ...base }',
  Var: () => 'options',
};

module.exports = {
  rule: 'require-upload-size-limit',
  domain: 48, // 6 packages x 8 option shapes
  traces: 1500,
  key: (s) => `pkg=${tag(s.pkg)} opts=${tag(s.opts)}`,
  code: (s) => {
    const p = tag(s.pkg);
    if (p === 'Local') {
      return `import cors from 'cors';\nfunction multer(o?: unknown) {}\nmulter(${OPTS[tag(s.opts)]('limits')});\ncors();\n`;
    }
    const { head, call, own, ctor } = PKG[p];
    const args = OPTS[tag(s.opts)](own);
    return [head, `const up = ${ctor ? 'new ' : ''}${call}(${args});`, ''].join(
      '\n',
    );
  },
};
