import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pngSize = file => {
  const b = readFileSync(join(root, file));
  assert.equal(b.toString('latin1', 1, 4), 'PNG', file + ' is not a PNG');
  return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20);
};
const manifest = () => JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));

test('the manifest names the podcast and uses the night colors', () => {
  const m = manifest();
  assert.deepEqual([m.name, m.short_name, m.start_url, m.display, m.background_color, m.theme_color],
    ['Pilgrim on the Path', 'On the Path', '/', 'standalone', '#12161D', '#12161D']);
});

test('every manifest icon exists at the size it claims', () => {
  for (const icon of manifest().icons) assert.equal(pngSize(icon.src.slice(1)), icon.sizes, icon.src);
});

test('the manifest offers a maskable icon', () => {
  assert.ok(manifest().icons.some(icon => icon.purpose === 'maskable'));
});

test('the favicons are 16, 32 and 48 pixels and the apple touch icon is 180', () => {
  assert.deepEqual(['favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'apple-touch-icon.png'].map(f => pngSize('assets/icons/' + f)), ['16x16', '32x32', '48x48', '180x180']);
});

test('favicon.ico holds the 16 and 32 pixel icons', () => {
  const b = readFileSync(join(root, 'assets/icons/favicon.ico'));
  assert.deepEqual([b.readUInt16LE(2), b.readUInt16LE(4), b[6], b[22]], [1, 2, 16, 32]);
});

test('every page head links the icons and the manifest', () => {
  const head = readFileSync(join(root, 'templates/partials/head-assets.html'), 'utf8');
  for (const href of ['/favicon.ico', '/assets/icons/favicon-32.png', '/assets/icons/favicon-16.png', '/assets/icons/favicon-48.png', '/assets/icons/apple-touch-icon.png', '/manifest.webmanifest']) {
    assert.ok(head.includes('href="' + href + '"'), href);
  }
});

test('the footer links Pilgrim on both app stores, with the click events the landing uses', () => {
  const footer = readFileSync(join(root, 'templates/partials/footer.html'), 'utf8');
  assert.ok(footer.includes('href="https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056" data-umami-event="click-app-store" data-umami-event-placement="podcast-footer"'));
  assert.ok(footer.includes('href="https://play.google.com/store/apps/details?id=org.walktalkmeditate.pilgrim" data-umami-event="click-google-play" data-umami-event-placement="podcast-footer"'));
});
