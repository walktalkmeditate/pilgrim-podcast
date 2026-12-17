const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const scripts = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && !f.endsWith('.test.js'));
const pages = ['index.html'].map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]);

// Episode pages live at /ep/N-slug/, so anything relative to the page would resolve under that folder.
test('browser scripts fetch episode data from the site root', () => {
  for (const file of scripts) assert.ok(!/['"]episodes\//.test(fs.readFileSync(path.join(__dirname, file), 'utf8')), file);
});

test('pages load their styles, scripts, icons and feed from the site root', () => {
  for (const [file, html] of pages) {
    const relative = html.match(/(?:src|href)="(?!\/|https?:|#|\{\{)[^"]*"/);
    assert.equal(relative, null, file + ' has ' + (relative && relative[0]));
  }
});
