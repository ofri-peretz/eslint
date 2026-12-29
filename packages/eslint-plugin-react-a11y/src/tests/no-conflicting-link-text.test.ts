import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noConflictingLinkText } from '../rules/no-conflicting-link-text';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-conflicting-link-text', noConflictingLinkText, {
  valid: [
    {
      name: 'should allow the same text to the same target',
      code: '<div><a href="/a">Same</a><a href="/a">Same</a></div>',
    },
    {
      name: 'should allow different texts',
      code: '<div><a href="/a">One</a><a href="/b">Two</a></div>',
    },
    {
      name: 'should treat http and https as one scheme',
      code: '<div><a href="http://x.com/p">Same</a><a href="https://x.com/p">Same</a></div>',
    },
    {
      name: 'should read a scheme without slashes as relative',
      code: '<div><a href="https:pricing">Same</a><a href="/pricing">Same</a></div>',
    },
    {
      name: 'should ignore an in-page fragment',
      code: '<div><a href="/p#intro">Same</a><a href="/p#end">Same</a></div>',
    },
    {
      name: 'should treat a template href as a string',
      code: '<div><a href={`/a`}>Same</a><a href="/a">Same</a></div>',
    },
    {
      name: 'should allow one unparsable href repeated',
      code: '<div><a href="http://[">Same</a><a href="http://[">Same</a></div>',
    },
    {
      name: 'should allow one mail address repeated',
      code: '<div><a href="mailto:a@x.test">Same</a><a href="mailto:a@x.test">Same</a></div>',
    },
    {
      name: 'should skip a link with a dynamic href',
      code: '<div><a href={url}>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link with no href',
      code: '<div><a>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose href renders nothing',
      code: '<div><a href={undefined}>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should not compare links under different parents',
      code: '<div><div><a href="/a">Same</a></div><div><a href="/b">Same</a></div></div>',
    },
    {
      name: 'should not compare role link elements',
      code: '<div><span role="link">Same</span><span role="link">Same</span></div>',
    },
    {
      name: 'should skip a link with a spread',
      code: '<div><a {...p} href="/a">Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip an aria-hidden link',
      code: '<div><a href="/a" aria-hidden={true}>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a hidden link',
      code: '<div><a href="/a" hidden>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link styled display none',
      code: '<div><a href="/a" style={{ display: \'NONE\' }}>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip links inside a hidden ancestor',
      code: '<section aria-hidden="true"><div><a href="/a">Same</a><a href="/b">Same</a></div></section>',
    },
    {
      name: 'should skip links inside an ancestor that spreads props',
      code: '<div {...p}><a href="/a">Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should prefer aria-labelledby to label and text',
      code: '<div><a href="/a" aria-labelledby="x" aria-label="A">One</a><a href="/a" aria-labelledby="x">Two</a></div>',
    },
    {
      name: 'should tell links apart by aria-labelledby',
      code: '<div><a href="/a" aria-labelledby="x">Same</a><a href="/b" aria-labelledby="y">Same</a></div>',
    },
    {
      name: 'should tell links apart by aria-label',
      code: '<div><a href="/a" aria-label="About A">Same</a><a href="/b" aria-label="About B">Same</a></div>',
    },
    {
      name: 'should skip a link with a dynamic aria-labelledby',
      code: '<div><a href="/a" aria-labelledby={id}>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link with a dynamic aria-label',
      code: '<div><a href="/a" aria-label={`More ${x}`}>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose aria-label is an element',
      code: '<div><a href="/a" aria-label=<Icon />>Same</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should tell numbers in the text apart',
      code: '<div><a href="/a">Item {1}</a><a href="/b">Item {2}</a></div>',
    },
    {
      name: 'should skip a link with dynamic text',
      code: '<div><a href="/a">{title}</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose template text has expressions',
      code: '<div><a href="/a">{`Same ${x}`}</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose children are spread',
      code: '<div><a href="/a">{...parts}</a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link with children as a prop',
      code: '<div><a href="/a" children={x} /><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link with injected HTML',
      code: '<div><a href="/a" dangerouslySetInnerHTML={h} /><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip links that have no name at all',
      code: '<div><a href="/a"><Icon /></a><a href="/b"><Icon /></a></div>',
    },
    {
      name: 'should skip a link whose title is unknown',
      code: '<div><a href="/a" title={t} /><a href="/b" title={t} /></div>',
    },
    {
      name: 'should skip a link whose nested element spreads props',
      code: '<div><a href="/a"><span {...p}>Same</span></a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose nested element has a children prop',
      code: '<div><a href="/a"><span children={c} /></a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose nested element injects HTML',
      code: '<div><a href="/a"><span dangerouslySetInnerHTML={h} /></a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose nested element is labelled by another',
      code: '<div><a href="/a"><span aria-labelledby="l">Same</span></a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose nested labelledby is unknown',
      code: '<div><a href="/a"><span aria-labelledby={l}>Same</span></a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose nested label is unknown',
      code: '<div><a href="/a"><span aria-label={l}>Same</span></a><a href="/b">Same</a></div>',
    },
    {
      name: 'should skip a link whose image alt is unknown',
      code: '<div><a href="/a"><img alt={alt} /></a><a href="/b">Same</a></div>',
    },
    {
      name: 'should tell links apart by a nested label',
      code: '<div><a href="/a"><svg aria-label="Get" /></a><a href="/b"><svg aria-label="Put" /></a></div>',
    },
    {
      name: 'should not compare ternary branches',
      code: '<div>{c ? <a href="/a">Same</a> : <a href="/b">Same</a>}</div>',
    },
    {
      name: 'should not compare any branch of a chained ternary',
      code: '<div>{a ? <a href="/a">Same</a> : b ? <a href="/b">Same</a> : <a href="/c">Same</a>}</div>',
    },
    {
      name: 'should not compare the two sides of if and else',
      code: 'function F(c) { if (c) { return <a href="/a">Same</a>; } else { return <a href="/b">Same</a>; } }',
    },
    {
      name: 'should not compare the statements of if and else',
      code: 'function F(c) { let x; if (c) { x = <a href="/a">Same</a>; } else { x = <a href="/b">Same</a>; } return x; }',
    },
    {
      name: 'should not compare an early return with what follows',
      code: 'function F(a, b) { if (a) return <a href="/a">Same</a>; if (b) return <a href="/b">Same</a>; return <a href="/c">Same</a>; }',
    },
    {
      name: 'should treat a throwing guard as an exit',
      code: 'function F(c) { if (c) { throw wrap(<a href="/a">Same</a>); } return <a href="/b">Same</a>; }',
    },
    {
      name: 'should treat a guard whose both arms return as an exit',
      code: 'function F(c, d) { if (c) { if (d) { log(<a href="/a">Same</a>); return 1; } else { return 2; } } return <a href="/b">Same</a>; }',
    },
    {
      name: 'should not compare switch cases',
      code: 'function F(s) { switch (s) { case 1: return <a href="/a">Same</a>; default: return <a href="/b">Same</a>; } }',
    },
    {
      name: 'should not compare two components',
      code: 'function A() { return <a href="/a">Same</a>; } function B() { return <a href="/b">Same</a>; }',
    },
    {
      name: 'should keep a helper apart from the file',
      code: 'const h = () => <a href="/a">Same</a>; const b = <a href="/b">Same</a>;',
    },
    {
      name: 'should keep a callback passed to a plain function apart',
      code: '<div><a href="/a">Same</a>{run(() => <a href="/b">Same</a>)}</div>',
    },
    {
      name: 'should keep a dynamic method call apart',
      code: '<div><a href="/a">Same</a>{x[method](() => <a href="/b">Same</a>)}</div>',
    },
    {
      name: 'should keep a callback that is not the mapper apart',
      code: '<div><a href="/a">Same</a>{x.map(seed, () => <a href="/b">Same</a>)}</div>',
    },
    {
      name: 'should keep another receiver of from apart',
      code: '<div><a href="/a">Same</a>{c.from(items, () => <a href="/b">Same</a>)}</div>',
    },
    {
      name: 'should keep a nested receiver of from apart',
      code: '<div><a href="/a">Same</a>{c.d.from(items, () => <a href="/b">Same</a>)}</div>',
    },
    {
      name: 'should keep the thisArg of Array.from apart',
      code: '<div><a href="/a">Same</a>{Array.from(items, x => x, () => <a href="/b">Same</a>)}</div>',
    },
    {
      name: 'should not follow Array.from used as a condition',
      code: '<div><a href="/a">Same</a>{Array.from(items, () => <a href="/b">Same</a>) && \'Ready\'}</div>',
    },
    {
      name: 'should not follow Array.from spread into a call',
      code: '<div><a href="/a">Same</a>{count(...Array.from(items, () => <a href="/b">Same</a>))}</div>',
    },
    {
      name: 'should not follow Array.from spread into an object',
      code: '<div><a href="/a">Same</a>{f({ ...Array.from(items, () => <a href="/b">Same</a>) })}</div>',
    },
    {
      name: 'should not follow Array.from read for its length',
      code: '<div><a href="/a">Same</a>{Array.from(items, () => <a href="/b">Same</a>).length}</div>',
    },
    {
      name: 'should not follow Array.from used as a ternary test',
      code: '<div><a href="/a">Same</a>{Array.from(items, () => <a href="/b">Same</a>) ? 1 : 2}</div>',
    },
    {
      name: 'should not follow Array.from passed to a prop',
      code: '<div><a href="/a">Same</a><List items={Array.from(items, () => <a href="/b">Same</a>)} /></div>',
    },
    {
      name: 'should not follow Array.from returned by a plain callback',
      code: '<div><a href="/a">Same</a>{run(() => Array.from(i, () => <a href="/b">Same</a>))}</div>',
    },
  ],
  invalid: [
    {
      name: 'should treat a quoted method name like the dotted one',
      code: '<div><a href="/a">Same</a>{x[\'map\'](() => <a href="/b">Same</a>)}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through Array.from as the body of a flatMap arrow',
      code: '<div><a href="/b">Same</a>{g.flatMap(x => Array.from(x, () => <a href="/a">Same</a>))}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should report the same text with another target',
      code: '<div><a href="/a">Same</a><a href="/b">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should ignore case and extra spaces in the text',
      code: '<div><a href="/a"> Enterprise   Plan </a><a href="/b">enterprise plan</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should tell hosts apart',
      code: '<div><a href="https://x.com/c">Same</a><a href="https://y.com/c">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should keep the host of a protocol-relative href',
      code: '<div><a href="  //cdn.x.com/w">Same</a><a href="/w">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare the query string in order',
      code: '<div><a href="/f?a=1&b=2">Same</a><a href="/f?b=2&a=1">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should keep a routing fragment',
      code: '<div><a href="/app#/x">Same</a><a href="/app#!y">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare targets of other schemes',
      code: '<div><a href="mailto:a@x.test">Same</a><a href="mailto:b@x.test">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should report each link against the closest earlier one',
      code: '<div><a href="/1">Same</a><a href="/2">Same</a><a href="/1">Same</a><a href="/3">Same</a></div>',
      errors: [
        { messageId: 'conflictingLinkText' },
        { messageId: 'conflictingLinkText' },
        { messageId: 'conflictingLinkText' },
      ],
    },
    {
      name: 'should compare links whose aria-hidden is false',
      code: '<div><a href="/a" aria-hidden={false}>Same</a><a href="/b" hidden={false}>Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare links whose hidden is unknown',
      code: '<div><a href="/a" hidden={Boolean(0)}>Same</a><a href="/b" style={s}>Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare links with a string style',
      code: '<div><a href="/a" style="display:none">Same</a><a href="/b">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare links under an ancestor of unknown visibility',
      code: '<div aria-hidden={x}><a href="/a">Same</a><a href="/b">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should fall through an empty aria-labelledby and aria-label',
      code: '<div><a href="/a" aria-labelledby="" aria-label="">Same</a><a href="/b">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare aria-label over the text',
      code: '<div><a href="/a" aria-label={`Help`}>FAQ</a><a href="/b" aria-label="Help">Support</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare aria-labelledby ids',
      code: '<div><a href="/a" aria-labelledby="x">One</a><a href="/b" aria-labelledby="x">Two</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should fall through an aria-label that renders nothing',
      code: '<div><a href="/a" aria-label={undefined}>Same</a><a href="/b">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should read template, number and fragment text',
      code: '<div><a href="/a">{`Item`} <>{3}</>{/* c */}{undefined}{true}</a><a href="/b">Item 3</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should read the alt of a nested image',
      code: '<div><a href="/a"><img alt="Team" /></a><a href="/b"><img alt="Team" /></a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should read a nested label',
      code: '<div><a href="/a"><svg aria-label="Export" /></a><a href="/b">Export</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should skip nested content hidden from readers',
      code: '<div><a href="/a"><span aria-hidden="true">1</span> Cart</a><a href="/b"><b>Cart</b></a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should fall through an empty nested aria-labelledby',
      code: '<div><a href="/a"><span aria-labelledby="">Save</span></a><a href="/b">Save</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should use the title when there is no text',
      code: '<div><a href="/a" title="Get" /><a href="/b" title="Get" /></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare links in an array under one parent',
      code: '<div>{[<a href="/a">Same</a>, <a href="/b">Same</a>]}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare a ternary branch with a later link',
      code: '<div>{c ? <a href="/a">Same</a> : <a href="/b">Same</a>}{isAdmin && <a href="/a">Same</a>}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare links behind unrelated conditions',
      code: '<div>{[x && <a href="/a">Same</a>, y && <a href="/b">Same</a>]}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare links after a guard that does not exit',
      code: 'function F(c) { if (c) { <a href="/a">Same</a>; } return <a href="/b">Same</a>; }',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare two links after the same guard',
      code: 'function F(c) { if (c) return 1; const x = <a href="/a">Same</a>; return <a href="/b">Same</a>; }',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare a link in a switch discriminant with a case',
      code: 'function F() { switch (t(<a href="/a">Same</a>)) { case 1: return <a href="/b">Same</a>; } }',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare links with no element around them',
      code: 'function F() { <a href="/a">Same</a>; return <a href="/b">Same</a>; }',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should compare links under a fragment',
      code: '<><a href="/a">Same</a><a href="/b">Same</a></>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through map',
      code: '<div>{items.map(() => <a href="/a">Same</a>)}<a href="/b">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through a map that returns in a block',
      code: '<div>{items.map(function (x) { return <a href="/a">Same</a>; })}<a href="/b">Same</a></div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through Array.from spread into an array',
      code: '<><a href="/b">Same</a>{[...Array.from(items, () => <a href="/a">Same</a>)]}</>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through Array.from returned to flatMap',
      code: '<div><a href="/b">Same</a>{groups.flatMap(g => { return Array.from(g, () => <a href="/a">Same</a>); })}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through Array.from in conditionals and casts',
      code: '<div><a href="/b">Same</a>{c ? null : ready && (Array.from(i, () => <a href="/a">Same</a>)! as El[])}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through Array.from after or',
      code: '<div><a href="/b">Same</a>{Array.from(i, () => <a href="/a">Same</a>) || null}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through Array.from with satisfies and optional chaining',
      code: '<div><a href="/b">Same</a>{(Array.from(i, () => <a href="/a">Same</a>) satisfies El[])}{x?.y(1)}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through an optional Array.from chain',
      code: '<div><a href="/b">Same</a>{Array?.from(i, () => <a href="/a">Same</a>)}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should look through Array.from inside an array literal',
      code: '<div><a href="/b">Same</a>{[Array.from(i, () => <a href="/a">Same</a>)]}</div>',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
    {
      name: 'should report a link in a condition and one in its branch',
      code: 'function F() { if (track(<a href="/a">Same</a>)) return <a href="/b">Same</a>; return null; }',
      errors: [{ messageId: 'conflictingLinkText' }],
    },
  ],
});
