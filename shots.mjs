// shots.mjs — playtests "The Keeper's Light" in a real headless Chromium
// over CDP and takes its screenshots. No dependencies: Node 22+ stdlib plus
// the global WebSocket client.
//
//   node shots.mjs            # full playthrough test + 4 screenshots
//   node shots.mjs --shots-only
//
// It serves game/ on 127.0.0.1, clicks through the whole game with real
// mouse events (title -> Tam -> boat -> chest -> door -> lamp), asserts the
// win screen, records every console error and every network request, and
// writes screenshots/1-start.jpg … 4-end.jpg (1280x720 JPEG, quality 85).
// Exits non-zero if the playthrough fails, a console error appears, or any
// request leaves the local server.

import { createServer } from 'node:http';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execSync } from 'node:child_process';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = resolve(here, 'game');
const shotsDir = resolve(here, 'screenshots');
const PORT = 8123;
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = resolve(join(gameRoot, path));
  if (!file.startsWith(gameRoot)) { res.writeHead(403); res.end(); return; }
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end();
  }
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id !== undefined && this.pending.has(data.id)) {
        const { resolve: res, reject: rej } = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (data.error) rej(new Error(JSON.stringify(data.error)));
        else res(data.result);
      } else if (data.method) {
        this.events.push(data);
      }
    };
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`page exception: ${JSON.stringify(r.exceptionDetails)}`);
    return r.result.value;
  }
}

async function main() {
  const shotsOnly = process.argv.includes('--shots-only');
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const profile = `/tmp/wren-chrome-${process.pid}`;
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    `--remote-debugging-port=9222`, `--user-data-dir=${profile}`,
    '--window-size=1280,720', '--hide-scrollbars', 'about:blank',
  ], { stdio: 'ignore' });
  try {
    let targets;
    for (let i = 0; i < 50; i += 1) {
      await sleep(200);
      try {
        targets = await (await fetch('http://127.0.0.1:9222/json/list')).json();
        break;
      } catch { /* not up yet */ }
    }
    if (!targets) throw new Error('chrome did not start a devtools endpoint');
    const page = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    const cdp = new Cdp(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

    const consoleErrors = [];
    const externalRequests = [];
    const seenEvents = () => {
      for (const e of cdp.events.splice(0)) {
        if (e.method === 'Runtime.exceptionThrown') consoleErrors.push(JSON.stringify(e.params.exceptionDetails).slice(0, 300));
        if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') consoleErrors.push(e.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
        if (e.method === 'Network.requestWillBeSent') {
          const url = e.params.request.url;
          if (!url.startsWith('http://127.0.0.1:8123') && !url.startsWith('data:')) externalRequests.push(url);
        }
      }
    };

    async function navigate(path) {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}${path}` });
      await sleep(1500);
      seenEvents();
    }

    async function clickAt(x, y) {
      await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
      await sleep(350);
      seenEvents();
    }

    async function pressKey(key) {
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: key === 'Escape' ? 27 : 0 });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: key === 'Escape' ? 27 : 0 });
      await sleep(250);
      seenEvents();
    }

    async function shot(name, file) {
      await navigate(`/?shot=${name}`);
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      const buf = Buffer.from(r.data, 'base64');
      writeFileSync(join(shotsDir, file), buf);
      const size = statSync(join(shotsDir, file)).size;
      console.log(`${file}: ${size} bytes (${name})`);
      if (size > 262144) throw new Error(`${file} is over the 256 KiB cap`);
      seenEvents();
    }

    if (!shotsOnly) {
      // ---- full playthrough with real mouse clicks ----
      await navigate('/');
      const title = await cdp.eval(`window.__wren.world.screen`);
      if (title !== 'title') throw new Error(`expected title screen, got ${title}`);
      await clickAt(640, 438); // "Click to begin"
      if ((await cdp.eval(`window.__wren.world.screen`)) !== 'play') throw new Error('game did not start');
      await clickAt(251, 480); // Old Tam
      await pressKey('Escape'); // close the dialogue (it covers the beach)
      await clickAt(456, 610); // rowboat -> oil can
      if (!(await cdp.eval(`window.__wren.world.hasOil`))) throw new Error('oil can not picked up');
      await pressKey('Escape');
      await clickAt(344, 590); // old chest -> matches
      if (!(await cdp.eval(`window.__wren.world.hasMatches`))) throw new Error('matches not picked up');
      await pressKey('Escape');
      await clickAt(1082, 560); // lighthouse door -> pour oil
      if (!(await cdp.eval(`window.__wren.world.oilPoured`))) throw new Error('oil not poured');
      await pressKey('Escape');
      await clickAt(1082, 150); // lamp room -> strike the match
      const screen = await cdp.eval(`window.__wren.world.screen`);
      if (screen !== 'won') throw new Error(`expected won, got ${screen}`);
      // Screenshot the live win state as the end shot's twin check.
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      writeFileSync('/tmp/wren-win-live.jpg', Buffer.from(r.data, 'base64'));
      console.log('PLAYTHROUGH: title -> tam -> oil -> matches -> pour -> light -> WON');
      seenEvents();
    }

    await shot('start', '1-start.jpg');
    await shot('play', '2-play.jpg');
    await shot('pour', '3-pour.jpg');
    await shot('end', '4-end.jpg');

    seenEvents();
    if (consoleErrors.length > 0) throw new Error(`console errors: ${consoleErrors.join(' | ')}`);
    if (externalRequests.length > 0) throw new Error(`external requests: ${externalRequests.join(' | ')}`);
    console.log('CONSOLE: zero errors. NETWORK: zero external requests.');
    ws.close();
  } finally {
    chrome.kill('SIGKILL');
    server.close();
    execSync(`rm -rf ${profile}`);
  }
}

main().catch((err) => {
  console.error(`shots.mjs FAILED: ${err.message}`);
  process.exitCode = 1;
});
