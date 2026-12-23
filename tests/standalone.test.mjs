import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { standaloneHTML } from '../scripts/build-html.mjs';

const html = standaloneHTML();
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the standalone file embeds its styles, images, font and license', () => {
  // Check the actual document, excluding templates for on-demand webcam feeds.
  const markup = html.replaceAll(/<script>[\s\S]*?<\/script>/g, '');
  assert.ok(markup.includes('<html data-standalone '));
  assert.equal(markup.match(/<link rel="stylesheet"|<(?:script|img)\b[^>]*src="(?!data:)|url\((?!data:)/g), null);
  assert.ok(html.includes('href="data:image/svg+xml;base64,'));
  assert.ok(html.includes('src="data:image/svg+xml;base64,'));
  assert.ok(html.includes('url(data:font/woff2;base64,'));
  assert.ok(html.includes(read('assets/Inter-OFL.txt')));
  assert.equal(html.split('url(data:image/png;base64,').length - 1, 1);
  assert.equal(html.match(/<style>/g).length, 2);
});

test('all browser scripts run in source order after the app markup', () => {
  const files = [...read('index.html').matchAll(/<script defer src="([^"]+)"/g)].map(m => m[1]);
  const scripts = [...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];
  assert.ok(files.includes('app.js'));
  assert.equal(scripts.length, files.length);
  assert.ok(scripts[0].index > html.indexOf('</dialog>'));
  scripts.forEach(([, code], i) => {
    assert.equal(code, read(files[i]));
    new Script(code, { filename: files[i] });
  });
});
