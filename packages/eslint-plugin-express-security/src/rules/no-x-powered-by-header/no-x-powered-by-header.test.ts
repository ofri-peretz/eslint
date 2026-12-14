import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noXPoweredByHeader } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const ERR = [{ messageId: 'poweredByHeader' as const }];

describe('no-x-powered-by-header', () => {
  ruleTester.run('no-x-powered-by-header', noXPoweredByHeader, {
    valid: [
      {
        name: 'disable() on the app',
        code: `import express from 'express';
const app = express();
app.disable('x-powered-by');`,
      },
      {
        name: 'disable() is case-insensitive about the header name',
        code: `import express from 'express';
const app = express();
app.disable('X-Powered-By');`,
      },
      {
        name: "set('x-powered-by', false)",
        code: `import express from 'express';
const app = express();
app.set('x-powered-by', false);`,
      },
      {
        name: 'helmet with defaults removes the header',
        code: `import express from 'express';
import helmet from 'helmet';
const app = express();
app.use(helmet());`,
      },
      {
        name: 'helmet.hidePoweredBy()',
        code: `import express from 'express';
import helmet from 'helmet';
const app = express();
app.use(helmet.hidePoweredBy());`,
      },
      {
        name: 'helmet options in a variable may keep removal on',
        code: `import express from 'express';
import helmet from 'helmet';
const app = express();
app.use(helmet(options));`,
      },
      {
        name: 'helmet held in a variable abstains for the file',
        code: `import express from 'express';
import helmet from 'helmet';
const a = express();
const b = express();
const security = helmet();
a.use(security);`,
      },
      {
        name: 'helmet mounted on every app',
        code: `import express from 'express';
import helmet from 'helmet';
const a = express();
const b = express();
a.use(helmet());
b.use(helmet());`,
      },
      {
        name: 'helmet with other options still removes it',
        code: `import express from 'express';
import helmet from 'helmet';
const app = express();
app.use(helmet({ contentSecurityPolicy: false, ...rest }));`,
      },
      {
        name: 'an object that is not an express app',
        code: `import express from 'express';
const cache = new Map();
cache.get('x');`,
      },
      {
        name: 'a file with no express binding',
        code: `const app = express();`,
      },
      {
        name: 'set() of the header to something else is not a disable',
        code: `import express from 'express';
const app = express();
app.disable('x-powered-by');
app.set('etag', false);`,
      },
    ],
    invalid: [
      {
        name: 'an app with no handling',
        code: `import express from 'express';
const app = express();
app.listen(3000);`,
        errors: ERR,
      },
      {
        name: 'required express',
        code: `const express = require('express');
const app = express();`,
        errors: ERR,
      },
      {
        name: 'disable() on a different app does not cover this one',
        code: `import express from 'express';
const app = express();
const admin = express();
admin.disable('x-powered-by');`,
        errors: ERR,
      },
      {
        name: 'a different setting disabled',
        code: `import express from 'express';
const app = express();
app.disable('etag');`,
        errors: ERR,
      },
      {
        name: "set('x-powered-by', true) keeps the header",
        code: `import express from 'express';
const app = express();
app.set('x-powered-by', true);`,
        errors: ERR,
      },
      {
        name: 'helmet with xPoweredBy off keeps the header',
        code: `import express from 'express';
import helmet from 'helmet';
const app = express();
app.use(helmet({ xPoweredBy: false }));`,
        errors: ERR,
      },
      {
        name: 'helmet on one app does not cover another',
        code: `import express from 'express';
import helmet from 'helmet';
const a = express();
const b = express();
a.use(helmet());`,
        errors: ERR,
      },
      {
        name: 'helmet with hidePoweredBy off keeps the header',
        code: `import express from 'express';
import helmet from 'helmet';
const app = express();
app.use(helmet({ hidePoweredBy: false }));`,
        errors: ERR,
      },
      {
        name: 'helmet imported but never called',
        code: `import express from 'express';
import helmet from 'helmet';
const app = express();`,
        errors: ERR,
      },
      {
        name: 'two apps, both reported',
        code: `import express from 'express';
const a = express();
const b = express();`,
        errors: [
          { messageId: 'poweredByHeader' },
          { messageId: 'poweredByHeader' },
        ],
      },
      {
        name: 'a renamed express import',
        code: `import ex from 'express';
const app = ex();`,
        errors: ERR,
      },
    ],
  });
});
