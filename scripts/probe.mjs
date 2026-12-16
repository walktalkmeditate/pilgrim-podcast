// Drives a real-time headless Chrome over the DevTools protocol, because headless
// --virtual-time-budget screenshots freeze requestAnimationFrame and CSS transitions.
// Usage: node scripts/probe.mjs URL PROBE_FILE [width] [height] [flags]; see the README.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, probeFile, width = '1280', height = '900', ...flags] = process.argv.slice(2);
if (!url || !probeFile) {
  console.error('usage: node scripts/probe.mjs URL PROBE_FILE [width] [height] [--theme=] [--date=] [--reduced-motion] [--scheme=] [--block=] [--episodes=] [--init=] [--tabs=] [--settle=] [--shot=] [--problems]');
  process.exit(2);
}
const flag = name => (flags.find(f => f.startsWith('--' + name + '=')) || '').split('=').slice(1).join('=');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'probe-'));
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${width},${height}`, '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function json(path) {
  for (let i = 0; i < 60; i++) {
    try { return await (await fetch(`http://127.0.0.1:${port}${path}`)).json(); } catch { await sleep(100); }
  }
  throw new Error('Chrome did not open its debugging port ' + port);
}

const page = (await json('/json/list')).find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map(), problems = [];
const episodesBody = flag('episodes') ? Buffer.from(readFileSync(flag('episodes'))).toString('base64') : null;
ws.addEventListener('message', e => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') problems.push('exception: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 400));
  if (msg.method === 'Runtime.consoleAPICalled' && /error|warning/.test(msg.params.type)) problems.push(msg.params.type + ': ' + msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 400));
  if (msg.method === 'Fetch.requestPaused' && episodesBody) {
    ws.send(JSON.stringify({ id: ++id, method: 'Fetch.fulfillRequest', params: { requestId: msg.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: episodesBody } }));
  }
});
const send = (method, params = {}) => new Promise(resolve => { const n = ++id; pending.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })); });

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: +width, height: +height, deviceScaleFactor: 1, mobile: false });
  const media = [];
  if (flags.includes('--reduced-motion')) media.push({ name: 'prefers-reduced-motion', value: 'reduce' });
  if (flag('scheme')) media.push({ name: 'prefers-color-scheme', value: flag('scheme') });
  if (media.length) await send('Emulation.setEmulatedMedia', { features: media });
  const setup = [];
  if (flag('theme')) setup.push(`localStorage.setItem('theme', ${JSON.stringify(flag('theme'))});`);
  if (flag('date')) setup.push(`(() => { const Real = Date, offset = new Real(${JSON.stringify(flag('date'))}).getTime() - Real.now();
    class FakeDate extends Real { constructor(...a) { super(...(a.length ? a : [Real.now() + offset])); } static now() { return Real.now() + offset; } }
    window.Date = FakeDate; })();`);
  if (flag('init')) setup.push(readFileSync(flag('init'), 'utf8'));
  if (setup.length) await send('Page.addScriptToEvaluateOnNewDocument', { source: setup.join('\n') });
  await send('Network.setBlockedURLs', { urls: ['*analytics.walktalkmeditate.org*'].concat(flag('block') ? [flag('block')] : []) });
  if (episodesBody) await send('Fetch.enable', { patterns: [{ urlPattern: '*episodes/episodes.json*' }] });
  await send('Page.navigate', { url });
  await sleep(Number(flag('settle') || 2500));
  for (let i = 0; i < Number(flag('tabs') || 0); i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(60);
  }
  const body = readFileSync(probeFile, 'utf8');
  const result = await send('Runtime.evaluate', { expression: `(async () => { ${body} })()`, awaitPromise: true, returnByValue: true });
  if (!result.result) console.log('NO RESULT (did the page navigate away?)', JSON.stringify(result.error || result).slice(0, 400));
  else if (result.result.exceptionDetails) console.log('EXCEPTION', JSON.stringify(result.result.exceptionDetails).slice(0, 800));
  else console.log(JSON.stringify(result.result.result.value, null, 1));
  if (flags.includes('--problems')) console.log('PROBLEMS', JSON.stringify(problems, null, 1));
  if (flag('shot')) {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(flag('shot'), Buffer.from(shot.result.data, 'base64'));
  }
} finally {
  ws.close();
  const exited = new Promise(r => proc.once('exit', r));
  proc.kill();
  await Promise.race([exited, sleep(3000)]);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
