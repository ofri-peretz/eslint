import type { Rule } from 'eslint';
import { describe } from 'vitest';
import { noEmptyLinkText } from '../../rules/conventions/no-empty-link-text';
import { markdownRuleTester } from '../guidance/markdown-tester';

const rule = noEmptyLinkText as unknown as Rule.RuleModule;

describe('no-empty-link-text', () => {
  markdownRuleTester().run('no-empty-link-text', rule, {
    valid: [
      { name: 'should allow a link with text', code: '[docs](/u)' },
      { name: 'should allow inline code as text', code: '[`npm`](/u)' },
      {
        name: 'should allow an entity written inside code',
        code: '[`&nbsp;`](/u)',
      },
      { name: 'should allow an escaped entity', code: '[\\&nbsp;](/u)' },
      { name: 'should allow literal asterisks', code: '[** **](/u)' },
      {
        name: 'should allow literal tildes in commonmark',
        code: '[~~&nbsp;~~](/u)',
        language: 'markdown/commonmark',
      },
      {
        name: 'should allow a dollar pair without the math option',
        code: '[$ $](/u)',
      },
      {
        name: 'should allow inline math with content',
        code: '[$x$](/u)',
        languageOptions: { math: true },
      },
      {
        name: 'should allow an image with alt text',
        code: '[![Logo](a.svg)](/u)',
      },
      {
        name: 'should allow a footnote marker as content',
        code: '[[^n]](/u)\n\n[^n]: note',
      },
      {
        name: 'should allow a link holding any HTML',
        code: '[<img src="a.svg">](/u)',
      },
      {
        name: 'should allow HTML nested beside an image with empty alt',
        code: '[![](a.svg) *<span></span>*](/u)',
      },
      {
        name: 'should allow a reference link with text',
        code: '[docs][d]\n\n[d]: /u',
      },
      {
        name: 'should leave a reference with no definition alone',
        code: '[ ][missing]',
      },
      { name: 'should leave a standalone image alone', code: '![](a.svg)' },
      {
        name: 'should leave raw HTML anchors alone',
        code: '<a href="/u"></a>',
      },
      {
        name: 'should leave link syntax in a code block alone',
        code: '```md\n[](/u)\n```',
      },
      { name: 'should allow an autolink', code: '<https://example.com>' },
    ],
    invalid: [
      {
        name: 'should report an empty label',
        code: '[](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report an empty label with an anchor target',
        code: '[](#)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report spaces only',
        code: '[   ](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report a tab and a newline',
        code: '[\t\n](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report a hard break only',
        code: '[\\\n](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report a no-break space entity',
        code: '[&nbsp;](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report numeric space entities inside emphasis',
        code: '[*&#32;&#xA0;*](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report strong space inside a link',
        code: '[**&nbsp;**](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report deleted space in gfm',
        code: '[~~&nbsp;~~](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report blank inline code',
        code: '[` `](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report blank math with the math option',
        code: '[$ $](/u)',
        languageOptions: { math: true },
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report an image with no alt text',
        code: '[![](a.svg)](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report an image whose alt is a space, title or not',
        code: '[![&nbsp;](a.svg "Logo")](/u)',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should not count the link title',
        code: '[](/u "Docs")',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report an image reference with blank alt',
        code: '[![&nbsp;][d]](/u)\n\n[d]: a.svg',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report a full reference link with no text',
        code: '[&nbsp;][d]\n\n[d]: /u',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report a collapsed reference with no text',
        code: '[&nbsp;][]\n\n[&nbsp;]: /u',
        errors: [{ messageId: 'emptyLinkText' }],
      },
      {
        name: 'should report every empty link on a line',
        code: '[](/a) and [](/b)',
        errors: [
          { messageId: 'emptyLinkText' },
          { messageId: 'emptyLinkText' },
        ],
      },
      {
        name: 'should report in commonmark too',
        code: '[](/u)',
        language: 'markdown/commonmark',
        errors: [{ messageId: 'emptyLinkText' }],
      },
    ],
  });
});
