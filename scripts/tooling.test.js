const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'pages.yml'), 'utf8');

test('the deploy tests, builds the site and its cards, then publishes _site, in that order', () => {
  const steps = ['node --test', 'node scripts/build.mjs', 'bash scripts/build-og.sh', 'actions/upload-pages-artifact@v4', 'actions/deploy-pages@v4'];
  const at = steps.map(step => workflow.indexOf(step));
  assert.ok(at.every(i => i >= 0), JSON.stringify(at));
  assert.deepEqual(at.slice().sort((a, b) => a - b), at);
});

test('the deploy runs on pushes to main and on demand, and pull requests only build', () => {
  assert.match(workflow, /push:\s*\n\s*branches: \[main\]/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /if: github\.event_name != 'pull_request'/);
});

test('the deploy may publish to Pages', () => {
  assert.match(workflow, /pages: write/);
  assert.match(workflow, /id-token: write/);
});

test('the runner is checked for Chrome and ImageMagick before the cards render', () => {
  assert.ok(workflow.indexOf('command -v google-chrome') > -1 && workflow.indexOf('command -v google-chrome') < workflow.indexOf('bash scripts/build-og.sh'));
  assert.ok(workflow.includes('command -v magick'));
});

test('the built site is never committed', () => {
  assert.match(fs.readFileSync(path.join(root, '.gitignore'), 'utf8'), /^_site\/$/m);
});

test('the runner installs ImageMagick before checking for it, since ubuntu-latest no longer ships it', () => {
  const install = workflow.indexOf('apt-get install -y --no-install-recommends imagemagick');
  assert.ok(install > -1 && install < workflow.indexOf('command -v magick'));
});
