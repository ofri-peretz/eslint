/**
 * Tests for prefer-event-target rule
 * Prefer EventTarget over EventEmitter
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferEventTarget } from '../rules/prefer-event-target';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

describe('prefer-event-target', () => {
  describe('import detection', () => {
    ruleTester.run('detect EventEmitter import', preferEventTarget, {
      valid: [
        // EventTarget is fine
        {
          name: 'EventTarget is the platform-native emitter',
          code: 'class MyEmitter extends EventTarget {}',
        },
        // Allow when option is set
        {
          code: 'import { EventEmitter } from "events";',
          options: [{ allowEventEmitter: true }],
        },
        // Other imports are fine
        { code: 'import { readFile } from "fs";' },
      ],
      invalid: [
        // Import from events module
        {
          name: 'importing the Node-only EventEmitter',
          code: 'import { EventEmitter } from "events";',
          // No fix. This previously asserted the rewritten binding as CORRECT
          // output, which pinned the bug in place: `events` exports no
          // `EventTarget` (it is a global), so the rewrite imported `undefined`,
          // and the use site was left referring to a name no longer bound.
          output: null,
          errors: [{ messageId: 'preferEventTarget' }],
        },
        // Import from node:events
        {
          code: 'import { EventEmitter } from "node:events";',
          // No fix. This previously asserted the rewritten binding as CORRECT
          // output, which pinned the bug in place: `events` exports no
          // `EventTarget` (it is a global), so the rewrite imported `undefined`,
          // and the use site was left referring to a name no longer bound.
          output: null,
          errors: [{ messageId: 'preferEventTarget' }],
        },
      ],
    });
  });

  describe('class extends detection', () => {
    ruleTester.run('detect EventEmitter class extension', preferEventTarget, {
      valid: [
        // Extending EventTarget is fine
        { code: 'class MyEmitter extends EventTarget {}' },
        // Extending other classes is fine
        { code: 'class MyError extends Error {}' },
      ],
      invalid: [
        // Class extending EventEmitter
        {
          code: 'class MyEmitter extends EventEmitter {}',
          errors: [{ messageId: 'preferEventTarget' }],
        },
      ],
    });
  });

  describe('require detection', () => {
    ruleTester.run('detect EventEmitter require', preferEventTarget, {
      valid: [
        // Allow when option is set
        {
          code: 'const { EventEmitter } = require("events");',
          options: [{ allowEventEmitter: true }],
        },
      ],
      invalid: [
        // Destructuring require
        {
          code: 'const { EventEmitter } = require("events");',
          // No fix. This previously asserted the rewritten binding as CORRECT
          // output, which pinned the bug in place: `events` exports no
          // `EventTarget` (it is a global), so the rewrite imported `undefined`,
          // and the use site was left referring to a name no longer bound.
          output: null,
          errors: [{ messageId: 'preferEventTarget' }],
        },
      ],
    });
  });

  describe('MemberExpression detection', () => {
    ruleTester.run('detect require().EventEmitter', preferEventTarget, {
      valid: [
        // Not events module
        { code: 'const x = require("http").Server;' },
      ],
      invalid: [
        // require('events').EventEmitter
        {
          code: 'const emitter = new (require("events").EventEmitter)();',
          errors: [{ messageId: 'preferEventTarget' }],
        },
        // require('node:events').EventEmitter
        {
          code: 'const emitter = new (require("node:events").EventEmitter)();',
          errors: [{ messageId: 'preferEventTarget' }],
        },
        // Variable access: events.EventEmitter
        {
          code: 'const emitter = new events.EventEmitter();',
          errors: [{ messageId: 'preferEventTarget' }],
        },
        // nodeEvents.EventEmitter
        {
          code: 'const emitter = new nodeEvents.EventEmitter();',
          errors: [{ messageId: 'preferEventTarget' }],
        },
      ],
    });
  });

  describe('ClassExpression extends', () => {
    ruleTester.run(
      'detect ClassExpression extends EventEmitter',
      preferEventTarget,
      {
        valid: [
          // ClassExpression extending EventTarget is fine
          { code: 'const MyEmitter = class extends EventTarget {};' },
        ],
        invalid: [
          // ClassExpression extending EventEmitter
          {
            code: 'const MyEmitter = class extends EventEmitter {};',
            errors: [{ messageId: 'preferEventTarget' }],
          },
          // ClassExpression extending events.EventEmitter (MemberExpression superclass)
          // Rule fires on both MemberExpression and class-extends visitors
          {
            code: 'const MyEmitter = class extends events.EventEmitter {};',
            errors: [
              { messageId: 'preferEventTarget' },
              { messageId: 'preferEventTarget' },
            ],
          },
        ],
      },
    );
  });

  describe('require with node:events', () => {
    ruleTester.run('detect node:events require', preferEventTarget, {
      valid: [],
      invalid: [
        // Destructuring require from node:events
        {
          code: 'const { EventEmitter } = require("node:events");',
          // No fix. This previously asserted the rewritten binding as CORRECT
          // output, which pinned the bug in place: `events` exports no
          // `EventTarget` (it is a global), so the rewrite imported `undefined`,
          // and the use site was left referring to a name no longer bound.
          output: null,
          errors: [{ messageId: 'preferEventTarget' }],
        },
      ],
    });
  });

  // Found by the fidelity model (benchmarks/suites/fidelity/models/modernization):
  // the rule matched the NAMES `EventEmitter` and `events`, so a binding from
  // another module reported and the default / root bindings of `events` did not.
  describe('decides by where the binding comes from', () => {
    ruleTester.run('binding', preferEventTarget, {
      valid: [
        {
          name: "Angular's EventEmitter is not Node's",
          code: "import { EventEmitter } from '@angular/core';\nclass Bus extends EventEmitter {}",
        },
        {
          name: "a class the file declares is not Node's EventEmitter",
          code: 'class EventEmitter { on() {} }\nclass Bus extends EventEmitter {}',
        },
        {
          name: 'a parameter named events is an unknown value',
          code: 'function make(events: any) { return new events.EventEmitter(); }',
        },
        {
          name: 'a member of a parameter in extends is an unknown value',
          code: 'function make(lib: any) { return class extends lib.EventEmitter {}; }',
        },
        {
          name: 'another member of the events namespace is not EventEmitter',
          code: "import * as ev from 'events';\nclass Bus extends ev.once {}",
        },
        {
          name: 'a deeper member of the events namespace is not EventEmitter',
          code: "import * as ev from 'events';\nclass Bus extends ev.a.b {}",
        },
        {
          name: 'a require parameter is not the module loader',
          code: "function load(require: (id: string) => any) { const { EventEmitter } = require('events'); return EventEmitter; }",
        },
        {
          name: 'a member of a local require call is not the module loader',
          code: "function load(require: (id: string) => any) { return new (require('events').EventEmitter)(); }",
        },
        {
          name: 'a require made by something other than createRequire',
          code: "const require = makeLoader();\nconst { EventEmitter } = require('events');",
        },
        {
          name: 'a require function declaration is not the loader',
          code: "function require(id: string): any { return id; }\nconst { EventEmitter } = require('events');",
        },
        {
          name: 'other exports of events are not EventEmitter',
          code: "import { once } from 'events';\nvoid once;",
        },
      ],
      invalid: [
        {
          name: 'the default import of events is EventEmitter',
          code: "import Emitter from 'node:events';\nclass Bus extends Emitter {}",
          errors: [{ messageId: 'preferEventTarget' }],
        },
        {
          name: 'new on the default import',
          code: "import Emitter from 'events';\nconst bus = new Emitter();",
          errors: [{ messageId: 'preferEventTarget' }],
        },
        {
          name: 'the required module itself is EventEmitter',
          code: "const Emitter = require('node:events');\nconst bus = new Emitter();",
          errors: [{ messageId: 'preferEventTarget' }],
        },
        {
          name: 'a quoted key in a require destructure',
          code: "const { 'EventEmitter': Bus } = require('events');",
          errors: [{ messageId: 'preferEventTarget' }],
        },
        {
          name: 'extends on a named import reports once, at the import',
          code: "import { EventEmitter } from 'events';\nclass Bus extends EventEmitter {}",
          errors: [{ messageId: 'preferEventTarget', line: 1 }],
        },
        {
          name: 'extends on a destructured require reports once, at the require',
          code: "const { EventEmitter } = require('events');\nclass Bus extends EventEmitter {}",
          errors: [{ messageId: 'preferEventTarget', line: 1 }],
        },
        {
          name: 'a createRequire loader is the module loader',
          code: "import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);\nconst { EventEmitter } = require('events');",
          errors: [{ messageId: 'preferEventTarget' }],
        },
        {
          name: 'new on a named import reports once, at the import',
          code: "import { EventEmitter } from 'events';\nconst bus = new EventEmitter();",
          errors: [{ messageId: 'preferEventTarget' }],
        },
        {
          name: 'a namespace member used with new',
          code: "import * as ev from 'events';\nconst bus = new ev.EventEmitter();",
          errors: [{ messageId: 'preferEventTarget' }],
        },
      ],
    });
  });
});
