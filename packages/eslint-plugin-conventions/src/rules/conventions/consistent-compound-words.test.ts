import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentCompoundWords } from './consistent-compound-words';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const errors = [{ messageId: 'violation' as const }];
const said = (name: string, use: string) => [
  { messageId: 'violation' as const, data: { name, use } },
];

ruleTester.run('consistent-compound-words', consistentCompoundWords, {
  valid: [
    {
      name: 'accepts: joined word',
      code: 'const callback = 1; const onCallback = 2;',
    },
    {
      name: 'accepts: longer word and constants',
      code: 'const callBacking = 1; const CALLBACK_URL = 2; const recallBack = 3;',
    },
    {
      name: 'accepts: globals and usage only',
      code: 'foo.callBack(); new CallBack();',
    },
    {
      name: 'accepts: shorthand destructuring',
      code: 'const { callBack, timeOut = 1, toolTip = 2 } = x;',
    },
    {
      name: 'accepts: imported names',
      code: "import { callBack, 'sideBar' as sideBar } from 'x'; import CallBack from 'pkg'; import * as dataBase from 'db';",
    },
    {
      name: 'accepts: properties off by default',
      code: 'x = { callBack: 1 }; x.callBack = 2; class A { callBack; }',
    },
    {
      name: 'accepts: keys owned elsewhere',
      code: 'const { callBack: cb } = x; x.callBack(); y = { callBack }; z[dynamic] = 1;',
      options: [{ checkProperties: true }],
    },
    {
      name: 'accepts: allowed name',
      code: 'const callBack = 1;',
      options: [{ allow: ['callBack'] }],
    },
    {
      name: 'accepts: disabled entry',
      code: 'const callBack = 1;',
      options: [{ replacements: { callBack: false } }],
    },
    {
      name: 'accepts: defaults off',
      code: 'const callBack = 1;',
      options: [{ extendDefaults: false }],
    },
  ],
  invalid: [
    { name: 'reports: callBack', code: 'const callBack = 1;', errors },
    { name: 'reports: checkBox', code: 'const checkBox = 1;', errors },
    { name: 'reports: dataBase', code: 'const dataBase = 1;', errors },
    { name: 'reports: downLoad', code: 'const downLoad = 1;', errors },
    { name: 'reports: feedBack', code: 'const feedBack = 1;', errors },
    { name: 'reports: frameWork', code: 'const frameWork = 1;', errors },
    { name: 'reports: keyBoard', code: 'const keyBoard = 1;', errors },
    { name: 'reports: lifeCycle', code: 'const lifeCycle = 1;', errors },
    { name: 'reports: metaData', code: 'const metaData = 1;', errors },
    { name: 'reports: nameSpace', code: 'const nameSpace = 1;', errors },
    { name: 'reports: passWord', code: 'const passWord = 1;', errors },
    { name: 'reports: payLoad', code: 'const payLoad = 1;', errors },
    { name: 'reports: placeHolder', code: 'const placeHolder = 1;', errors },
    { name: 'reports: screenShot', code: 'const screenShot = 1;', errors },
    { name: 'reports: sideBar', code: 'const sideBar = 1;', errors },
    { name: 'reports: timeStamp', code: 'const timeStamp = 1;', errors },
    { name: 'reports: toolTip', code: 'const toolTip = 1;', errors },
    { name: 'reports: upLoad', code: 'const upLoad = 1;', errors },
    { name: 'reports: viewPort', code: 'const viewPort = 1;', errors },
    { name: 'reports: webHook', code: 'const webHook = 1;', errors },
    { name: 'reports: whiteSpace', code: 'const whiteSpace = 1;', errors },
    { name: 'reports: workFlow', code: 'const workFlow = 1;', errors },
    { name: 'reports: workSpace', code: 'const workSpace = 1;', errors },
    {
      name: 'reports: inside a name',
      code: 'const onCallBackDone = 1;',
      errors: said('onCallBackDone', 'onCallbackDone'),
    },
    {
      name: 'reports: class once',
      code: 'class SideBar {}',
      errors: said('SideBar', 'Sidebar'),
    },
    {
      name: 'reports: leading underscore',
      code: 'const _callBack = 1;',
      errors: said('_callBack', '_callback'),
    },
    { name: 'reports: parameter', code: 'function f(callBack) {}', errors },
    {
      name: 'reports: renamed destructuring',
      code: 'const { a: callBack } = x;',
      errors,
    },
    {
      name: 'reports: renamed import',
      code: "import { a as callBack } from 'x';",
      errors,
    },
    {
      name: 'reports: local default import',
      code: "import callBack from './a';",
      errors,
    },
    {
      name: 'reports: import assignment',
      code: 'import callBack = NS.a;',
      errors,
    },
    {
      name: 'reports: longest entry first',
      code: 'const webHookUrl = 1;',
      options: [{ replacements: { webHookUrl: 'hookUrl' } }],
      errors: said('webHookUrl', 'hookUrl'),
    },
    {
      name: 'reports: object key',
      code: 'x = { callBack: 1 };',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: computed object key',
      code: "x = { ['callBack']: 1 };",
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: class field',
      code: 'class A { callBack; }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: class method',
      code: 'class A { callBack() {} }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: property signature',
      code: 'interface A { callBack: string }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: method signature',
      code: 'interface A { callBack(): void }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: member assignment',
      code: 'x.callBack = 1;',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: computed member assignment',
      code: "x['callBack'] = 1;",
      options: [{ checkProperties: true }],
      errors,
    },
  ],
});
