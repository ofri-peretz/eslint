/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The local names a rule reads are the project's own, so each list is an option
 * that REPLACES the default: a new name is matched and a default one is not.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noExposedDebugEndpoints } from './no-exposed-debug-endpoints';
import { noIdorResourceAccess } from './no-idor-resource-access';
import { noMissingSecurityHeaders } from './no-missing-security-headers';
import { noUserControlledRedirect } from './no-user-controlled-redirect';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-exposed-debug-endpoints', noExposedDebugEndpoints, {
  valid: [
    {
      name: 'a replaced list no longer matches a default name',
      code: "import 'express'; app.get('/debug', handler);",
      options: [{ appReceiverNames: ['web'] }],
    },
    {
      name: 'an unlisted receiver is not a route registration by default',
      code: "import 'express'; web.get('/debug', handler);",
    },
  ],
  invalid: [
    {
      name: 'a project name for the app is matched once listed',
      code: "import 'express'; web.get('/debug', handler);",
      options: [{ appReceiverNames: ['web'] }],
      errors: [{ messageId: 'violationDetected' }],
    },
  ],
});

ruleTester.run('no-idor-resource-access', noIdorResourceAccess, {
  valid: [
    {
      name: 'a replaced list no longer matches a default name',
      code: "import 'express'; app.get('/x/:id', (req, res) => Invoice.findById(req.params.id));",
      options: [{ requestNames: ['r'] }],
    },
    {
      name: 'the principal is recognised on the listed name too',
      code: "import 'express'; app.get('/x/:id', (r, w) => Invoice.findOne({ _id: r.params.id, owner: r.user.id }));",
      options: [{ requestNames: ['r'] }],
    },
    {
      name: 'listed names ignore case, and a quoted principal key counts',
      code: "import 'express'; app.get('/x/:id', (r, w) => Invoice.findOne({ _id: r.params.id, owner: r['auth'].id }));",
      options: [{ requestNames: ['R'] }],
    },
  ],
  invalid: [
    {
      name: 'a project name for the request is matched once listed',
      code: "import 'express'; app.get('/x/:id', (r, w) => Invoice.findById(r.params.id));",
      options: [{ requestNames: ['r'] }],
      errors: [{ messageId: 'unscopedResourceLookup' }],
    },
    {
      name: 'a key nested in the query object is matched on the listed name',
      code: "import 'express'; app.get('/x/:id', (r, w) => Invoice.findOne({ _id: r.params.id }));",
      options: [{ requestNames: ['r'] }],
      errors: [{ messageId: 'unscopedResourceLookup' }],
    },
  ],
});

ruleTester.run('no-idor-resource-access: quoted', noIdorResourceAccess, {
  valid: [
    {
      name: 'a key only known at run time does not name the request',
      code: "import 'express'; app.get('/x/:id', (req, res) => Invoice.findById(ctx[key].params.id));",
    },
  ],
  invalid: [
    {
      name: 'a request reached through a quoted key is still the request',
      code: "import 'express'; app.get('/x/:id', (req, res) => Invoice.findById(ctx['req'].params.id));",
      errors: [{ messageId: 'unscopedResourceLookup' }],
    },
  ],
});

ruleTester.run('no-missing-security-headers', noMissingSecurityHeaders, {
  valid: [
    {
      name: 'a replaced list no longer matches a default name',
      code: "import 'express'; app.get('/a', (req, res) => { res.set('X-Frame-Options', 'DENY'); });",
      options: [{ responseNames: ['w'] }],
    },
    {
      name: 'every header set through the listed name counts',
      code: "import 'express'; app.get('/a', (r, w) => { w.set('A', '1'); w.set('B', '1'); });",
      options: [{ responseNames: ['w'], requiredHeaders: ['A', 'B'] }],
    },
  ],
  invalid: [
    {
      name: 'a project name for the response is matched once listed',
      code: "import 'express'; app.get('/a', (r, w) => { w.set('X-Frame-Options', 'DENY'); });",
      options: [{ responseNames: ['w'] }],
      errors: [{ messageId: 'missingSecurityHeader' }],
    },
  ],
});

ruleTester.run('no-user-controlled-redirect', noUserControlledRedirect, {
  valid: [
    {
      name: 'a replaced response list no longer matches a default name',
      code: "import 'express'; app.get('/a', (req, res) => res.redirect(req.query.url));",
      options: [{ responseNames: ['w'] }],
    },
    {
      name: 'a replaced request list no longer matches a default name',
      code: "import 'express'; app.get('/a', (req, res) => res.redirect(req.query.url));",
      options: [{ requestNames: ['r'] }],
    },
  ],
  invalid: [
    {
      name: 'project names for both objects are matched once listed',
      code: "import 'express'; app.get('/a', (r, w) => w.redirect(r.query.url));",
      options: [{ requestNames: ['r'], responseNames: ['w'] }],
      errors: [{ messageId: 'openRedirect' }],
    },
    {
      name: 'requestObjects and responseObjects still add to the defaults',
      code: "import 'express'; app.get('/a', (r, w) => { w.redirect(req.query.url); res.redirect(r.query); });",
      options: [{ requestObjects: ['r'], responseObjects: ['w'] }],
      errors: [{ messageId: 'openRedirect' }, { messageId: 'openRedirect' }],
    },
  ],
});
