import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { preferAddEventListener } from '../rules/prefer-add-event-listener';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const EVENT_NAMES = [
  'click',
  'dblclick',
  'mousedown',
  'mouseup',
  'mousemove',
  'mouseover',
  'mouseout',
  'mouseenter',
  'mouseleave',
  'keydown',
  'keyup',
  'keypress',
  'change',
  'input',
  'submit',
  'focus',
  'blur',
  'load',
  'unload',
  'resize',
  'scroll',
  'message',
  'close',
  'open',
  'abort',
  'touchstart',
  'touchend',
  'touchmove',
  'touchcancel',
  'contextmenu',
  'wheel',
  'drag',
  'dragstart',
  'dragend',
  'dragover',
  'drop',
  'select',
  'reset',
  'paste',
  'copy',
  'cut',
  'play',
  'pause',
  'ended',
  'hashchange',
  'popstate',
  'beforeunload',
  'online',
  'offline',
  'storage',
  'readystatechange',
  'transitionend',
  'animationend',
  'pointerdown',
  'pointerup',
  'pointermove',
];

ruleTester.run('prefer-add-event-listener', preferAddEventListener, {
  valid: [
    { name: 'computed non-handler slot', code: 'el["data"] = fn;' },
    { name: 'addEventListener', code: 'el.addEventListener("click", fn);' },
    { name: 'clearing a handler with null', code: 'el.onclick = null;' },
    {
      name: 'clearing a handler with undefined',
      code: 'el.onclick = undefined;',
    },
    {
      name: 'window.onerror is not a drop-in',
      code: 'window.onerror = function (msg) {};',
    },
    { name: 'img.onerror is left alone too', code: 'img.onerror = fail;' },
    { name: 'process object', code: 'process.onclick = fn;' },
    { name: 'not an event name', code: 'el.onfoo = fn;' },
    {
      name: 'a property that merely starts with on',
      code: 'el.once = true; el.online = true;',
    },
    { name: 'compound assignment', code: 'el.onclick ||= fn;' },
    {
      name: 'assignment used as a value',
      code: 'const old = (el.onclick = fn);',
    },
    { name: 'reading the property', code: 'const h = el.onclick;' },
    { name: 'bare identifier target', code: 'onclick = fn;' },
    { name: 'computed identifier key', code: 'el[onclick] = fn;' },
    {
      name: 'private name is not a handler slot',
      code: 'class A { #onclick = null; m() { this.#onclick = fn; } }',
    },
    { name: 'void 0 clears the slot', code: 'el.onclick = void 0;' },
  ],
  invalid: [
    {
      name: 'unary non-void value',
      code: 'el.onclick = !disabled;',
      errors: [{ messageId: 'preferAddEventListener' }],
    },
    {
      name: 'function value',
      code: 'el.onclick = function () {};',
      errors: [{ messageId: 'preferAddEventListener' }],
    },
    {
      name: 'arrow value',
      code: 'button.onclick = () => go();',
      errors: [{ messageId: 'preferAddEventListener' }],
    },
    {
      name: 'identifier value',
      code: 'window.onload = init;',
      errors: [{ messageId: 'preferAddEventListener' }],
    },
    {
      name: 'nested receiver',
      code: 'a.b.onmessage = (e) => handle(e);',
      errors: [{ messageId: 'preferAddEventListener' }],
    },
    {
      name: 'this receiver',
      code: 'class A { m() { this.onkeydown = fn; } }',
      errors: [{ messageId: 'preferAddEventListener' }],
    },
    {
      name: 'two assignments',
      code: 'ws.onopen = a; ws.onclose = b;',
      errors: [
        { messageId: 'preferAddEventListener' },
        { messageId: 'preferAddEventListener' },
      ],
    },
    {
      name: 'a literal value is still an assignment',
      code: 'el.onclick = "go()";',
      errors: [{ messageId: 'preferAddEventListener' }],
    },
    {
      name: 'computed handler slot',
      code: 'el["onclick"] = fn;',
      errors: [{ messageId: 'preferAddEventListener' }],
    },
    ...EVENT_NAMES.map((event) => ({
      name: `on${event} assignment`,
      code: `el.on${event} = fn;`,
      errors: [{ messageId: 'preferAddEventListener' as const }],
    })),
  ],
});
