/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noCanvasToImage } from './no-canvas-to-image';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2024,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const typed = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

ruleTester.run('no-canvas-to-image', noCanvasToImage, {
  valid: [
    {
      name: 'allows: ctx.drawImage(canvas, 0, 0);',
      code: 'ctx.drawImage(canvas, 0, 0);',
    },
    { name: 'allows: f(x);', code: 'f(x);' },
    { name: 'allows: ctx.drawImage();', code: 'ctx.drawImage();' },
    { name: 'allows: ctx.drawImage(...a);', code: 'ctx.drawImage(...a);' },
    {
      name: 'allows: ctx.drawImage?.(loadImage(canvas.toDataURL()), 0, 0);',
      code: 'ctx.drawImage?.(loadImage(canvas.toDataURL()), 0, 0);',
    },
    {
      name: 'allows: ctx?.drawImage(x, 0, 0);',
      code: 'ctx?.drawImage(x, 0, 0);',
    },
    {
      name: 'allows: ctx.drawImage(await loadImage(chart.toDataURL()), 0, 0);',
      code: 'ctx.drawImage(await loadImage(chart.toDataURL()), 0, 0);',
    },
    {
      name: 'allows: ctx.drawImage(await loadImage(url), 0, 0);',
      code: 'ctx.drawImage(await loadImage(url), 0, 0);',
    },
    {
      name: 'allows: ctx.drawImage(await loadImage(), 0, 0);',
      code: 'ctx.drawImage(await loadImage(), 0, 0);',
    },
    {
      name: 'allows: ctx.drawImage(await other(c.toDataURL()), 0, 0);',
      code: 'ctx.drawImage(await other(c.toDataURL()), 0, 0);',
    },
    {
      name: 'allows: ctx.drawImage(loadImage?.(x), 0, 0);',
      code: 'ctx.drawImage(loadImage?.(x), 0, 0);',
    },
    {
      name: 'allows: ctx.drawImage(await loadImage(c.toBlob()), 0, 0);',
      code: 'ctx.drawImage(await loadImage(c.toBlob()), 0, 0);',
    },
    {
      name: 'allows: const canvas = document.createElement("canvas"); let i = await loadImage(canvas.toDataURL()); ctx.drawImage(i,',
      code: 'const canvas = document.createElement("canvas"); let i = await loadImage(canvas.toDataURL()); ctx.drawImage(i, 0, 0);',
    },
    {
      name: 'allows: const canvas = document.createElement("canvas"); const i = await loadImage(canvas.toDataURL()); log(i); ctx.dr',
      code: 'const canvas = document.createElement("canvas"); const i = await loadImage(canvas.toDataURL()); log(i); ctx.drawImage(i, 0, 0);',
    },
    {
      name: 'allows: const canvas = document.createElement("canvas"); ctx.drawImage(i, 0, 0); const i = await loadImage(canvas.toDa',
      code: 'const canvas = document.createElement("canvas"); ctx.drawImage(i, 0, 0); const i = await loadImage(canvas.toDataURL());',
    },
    {
      name: 'allows: ctx.putImageData(data, 0, 0);',
      code: 'ctx.putImageData(data, 0, 0);',
    },
    {
      name: 'allows: const d = ctx.getImageData(0, 0, 1, 1); d.data[0] = 0; ctx.putImageData(d, 0, 0);',
      code: 'const d = ctx.getImageData(0, 0, 1, 1); d.data[0] = 0; ctx.putImageData(d, 0, 0);',
    },
    {
      name: 'allows: ctx.drawImage(await loadImage(QRCode.toDataURL(text)), 0, 0);',
      code: 'ctx.drawImage(await loadImage(QRCode.toDataURL(text)), 0, 0);',
    },
    {
      name: 'allows: const c = new Chart(); ctx.drawImage(await loadImage(c.toDataURL()), 0, 0);',
      code: 'const c = new Chart(); ctx.drawImage(await loadImage(c.toDataURL()), 0, 0);',
    },
    {
      name: 'allows: const c = document.createElement("img"); ctx.drawImage(await loadImage(c.toDataURL()), 0, 0);',
      code: 'const c = document.createElement("img"); ctx.drawImage(await loadImage(c.toDataURL()), 0, 0);',
    },
  ],
  invalid: [
    {
      name: 'a canvas created inline is recognised without a variable',
      code: "ctx.drawImage(await loadImage(document.createElement('canvas').toDataURL()), 0, 0);",
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
    {
      name: 'reports: const canvas = document.createElement("canvas"); ctx.drawImage(await loadImage(canvas.toDataURL()), 0, 0);',
      code: 'const canvas = document.createElement("canvas"); ctx.drawImage(await loadImage(canvas.toDataURL()), 0, 0);',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
    {
      name: 'reports: const canvas = document.createElement("canvas"); const i = await loadImage(canvas.toDataURL()); ctx.drawImage(',
      code: 'const canvas = document.createElement("canvas"); const i = await loadImage(canvas.toDataURL()); ctx.drawImage(i, 0, 0);',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
    {
      name: 'reports: const c = new OffscreenCanvas(1, 1); ctx.drawImage(loadImage(c.toDataURL()), 0, 0);',
      code: 'const c = new OffscreenCanvas(1, 1); ctx.drawImage(loadImage(c.toDataURL()), 0, 0);',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
    {
      name: 'reports: const c = createCanvas(1, 1); ctx.drawImage(loadImage(c.toDataURL()), 0, 0);',
      code: 'const c = createCanvas(1, 1); ctx.drawImage(loadImage(c.toDataURL()), 0, 0);',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
    {
      name: 'reports: function f(c: HTMLCanvasElement) { ctx.drawImage(loadImage(c.toDataURL()), 0, 0); }',
      code: 'function f(c: HTMLCanvasElement) { ctx.drawImage(loadImage(c.toDataURL()), 0, 0); }',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
    {
      name: 'reports: this.c.getContext("2d"); ctx.drawImage(loadImage(this.c.toDataURL()), 0, 0);',
      code: 'this.c.getContext("2d"); ctx.drawImage(loadImage(this.c.toDataURL()), 0, 0);',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
    {
      name: 'reports: ctx.putImageData(ctx.getImageData(0, 0, 1, 1), 0, 0);',
      code: 'ctx.putImageData(ctx.getImageData(0, 0, 1, 1), 0, 0);',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
    {
      name: 'reports: const d = ctx.getImageData(0, 0, 1, 1); other.putImageData(d, 0, 0);',
      code: 'const d = ctx.getImageData(0, 0, 1, 1); other.putImageData(d, 0, 0);',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
  ],
});

typed.run('no-canvas-to-image (typed)', noCanvasToImage, {
  valid: [
    {
      name: 'allows: declare const ctx: any; declare function loadImage(s: string): any; declare const c: { toDataURL(): string }; ',
      code: 'declare const ctx: any; declare function loadImage(s: string): any; declare const c: { toDataURL(): string }; ctx.drawImage(loadImage(c.toDataURL()));',
      filename: 'file.ts',
    },
  ],
  invalid: [
    {
      name: 'reports: declare const ctx: any; declare function loadImage(s: string): any; declare const c: HTMLCanvasElement; ctx.dr',
      code: 'declare const ctx: any; declare function loadImage(s: string): any; declare const c: HTMLCanvasElement; ctx.drawImage(loadImage(c.toDataURL()));',
      filename: 'file.ts',
      errors: [{ messageId: 'canvasRoundTrip' }],
    },
  ],
});
