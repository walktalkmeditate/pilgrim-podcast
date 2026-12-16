const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('the screenshot frame page is not published from a tracked path', () => {
  assert.equal(fs.existsSync(path.join(__dirname, 'frame.html')), false);
});

test('shoot.sh writes its frame page into the ignored .shots folder and frames only same-origin pages', () => {
  const sh = fs.readFileSync(path.join(__dirname, 'shoot.sh'), 'utf8');
  assert.match(sh, /\.shots\/frame\.html/);
  assert.match(sh, /origin !== location\.origin/);
});
