const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  DataUrl:
    'export async function f(ctx) {\n  const canvas = document.createElement("canvas");\n  ctx.drawImage(await loadImage(canvas.toDataURL()), 0, 0);\n}',
  Pixels:
    'export function f(ctx, other) {\n  ctx.putImageData(other.getImageData(0, 0, 1, 1), 0, 0);\n}',
  Bracket:
    'export function f(ctx, other) {\n  ctx["putImageData"](other["getImageData"](0, 0, 1, 1), 0, 0);\n}',
  Direct: 'export function f(ctx, canvas) {\n  ctx.drawImage(canvas, 0, 0);\n}',
  QrCode:
    'export async function f(ctx, qr, url) {\n  ctx.drawImage(await loadImage(qr.toDataURL(url)), 0, 0);\n}',
  Edited:
    'export function f(ctx, other) {\n  const d = other.getImageData(0, 0, 1, 1);\n  d.data[0] = 0;\n  ctx.putImageData(d, 0, 0);\n}',
};

module.exports = {
  rule: 'no-canvas-to-image',
  domain: 6,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
