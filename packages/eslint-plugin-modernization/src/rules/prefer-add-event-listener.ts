/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferAddEventListener';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-add-event-listener.md';

/**
 * DOM event names whose `on<name>` property is a handler slot. `error` is left
 * out on purpose: `window.onerror` has a different signature from an
 * `error` listener, so `addEventListener` is not a drop-in.
 */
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
const HANDLERS = new Set(EVENT_NAMES.map((e) => `on${e}`));

/** Receivers that are Node/CommonJS objects, not event targets. */
const NON_DOM_OBJECTS = new Set(['process', 'module', 'exports']);

export const preferAddEventListener = createRule<RuleOptions, MessageIds>({
  name: 'prefer-add-event-listener',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer `addEventListener` over assigning to an `on<event>` handler property',
    },
    messages: {
      preferAddEventListener: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'on-event handler assignment',
        description:
          'Assigning to `on<event>` keeps one handler per element, so a later assignment silently replaces an earlier one',
        severity: 'LOW',
        fix: 'Use `target.addEventListener(<event>, handler)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (node.operator !== '=' || node.parent.type !== 'ExpressionStatement')
          return;
        const left = node.left;
        if (
          left.type !== 'MemberExpression' ||
          !HANDLERS.has(propertyName(left) as string)
        )
          return;
        // non-identifier objects have no `name`, so the lookup is simply false
        if (NON_DOM_OBJECTS.has((left.object as TSESTree.Identifier).name))
          return;
        // `el.onclick = null` clears the slot; addEventListener has no such form.
        const right = node.right;
        const clears =
          right.type === 'Literal'
            ? right.value === null
            : right.type === 'Identifier'
              ? right.name === 'undefined'
              : right.type === 'UnaryExpression' && right.operator === 'void';
        if (clears) return;
        context.report({ node, messageId: 'preferAddEventListener' });
      },
    };
  },
});
