// Minimal Chrome DevTools Protocol client for the store screenshot scripts.
// Uses only Node built-ins (global WebSocket, fetch), so the project gains no
// dependency. Each launch gets its own throwaway Chrome profile, which keeps
// the owner's browsers and their app data untouched.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME_PATH
  || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Start a headless Chrome and return a Page.
 * @param {{ lang?: string, width?: number, height?: number, scale?: number, mobile?: boolean, extraArgs?: string[], initScript?: string }} opts
 * `initScript` runs in every page before the page's own code.
 */
export async function launch({ lang = 'en-US', width = 412, height = 732, scale = 3, mobile = true, extraArgs = [], initScript } = {}) {
  const userDataDir = mkdtempSync(join(tmpdir(), 'speakeasy-shots-chrome-'));
  const proc = spawn(CHROME, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    `--lang=${lang}`,
    `--accept-lang=${lang},${lang.split('-')[0]}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    `--window-size=${width},${height}`,
    ...extraArgs,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  proc.on('error', () => {}); // a missing binary surfaces as the exit below

  // Kill Chrome and remove its profile. Best effort: a cleanup error must
  // never hide the error that caused it.
  const shutdown = async () => {
    try { proc.kill('SIGKILL'); } catch { /* already gone */ }
    await sleep(300);
    try { rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* left for the OS */ }
  };

  let browserWs;
  let ws;
  try {
  browserWs = await new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error('Chrome did not start')), 15000);
    proc.stderr.on('data', (d) => {
      buf += d.toString();
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', (code) => reject(new Error(`Chrome exited (${code})`)));
  });

  const port = new URL(browserWs).port;
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page');
  if (!pageTarget) throw new Error('Chrome started without a page');
  ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  } catch (err) {
    await shutdown();
    throw err;
  }

  let nextId = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} ${msg.error.data || ''}`));
      else resolve(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`DevTools call timed out: ${method}`));
    }, 20000);
    pending.set(id, {
      resolve: (v) => { clearTimeout(timer); resolve(v); },
      reject: (e) => { clearTimeout(timer); reject(e); },
    });
    ws.send(JSON.stringify({ id, method, params }));
  });

  try {
  // Grant the microphone up front so the card recorder works without a prompt.
  {
    const bws = new WebSocket(browserWs);
    await new Promise((r, j) => { bws.onopen = r; bws.onerror = j; });
    await new Promise((resolve) => {
      bws.onmessage = () => resolve();
      bws.send(JSON.stringify({ id: 1, method: 'Browser.grantPermissions', params: { permissions: ['audioCapture'] } }));
      setTimeout(resolve, 3000);
    });
    bws.close();
  }

  await send('Page.enable');
  if (initScript) await send('Page.addScriptToEvaluateOnNewDocument', { source: initScript });
  await send('Runtime.enable');
  await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
  await send('Emulation.setLocaleOverride', { locale: lang }).catch(() => {});
  } catch (err) {
    try { ws.close(); } catch { /* already closed */ }
    await shutdown();
    throw err;
  }

  const evalJs = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result.value;
  };

  const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', {
    type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse', ...extra,
  });

  /** Centre of the first element matching a selector, or of the element whose own text equals `text`. */
  const centre = async (target) => {
    const js = typeof target === 'string'
      ? `(() => { const el = document.querySelector(${JSON.stringify(target)}); if (!el) return null; el.scrollIntoView({block:'nearest'}); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`
      : `(() => { const want = ${JSON.stringify(target.text)}; const els = [...document.querySelectorAll('button, [role=button], a, label, input, div, span, p, h1, h2, h3')].filter(e => e.offsetParent !== null || e.getClientRects().length); const el = els.find(e => (e.getAttribute('aria-label') || '').trim() === want) || els.find(e => e.innerText && e.innerText.trim() === want); if (!el) return null; el.scrollIntoView({block:'nearest'}); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`;
    const p = await evalJs(js);
    if (!p) throw new Error(`Not found: ${JSON.stringify(target)}`);
    return p;
  };

  const page = {
    send,
    eval: evalJs,
    async goto(url) {
      await send('Page.navigate', { url });
      await page.waitFor('document.readyState === "complete"');
      await sleep(800);
    },
    async waitFor(expression, timeout = 10000) {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        if (await evalJs(`!!(${expression})`).catch(() => false)) return;
        await sleep(100);
      }
      throw new Error(`Timed out waiting for: ${expression}`);
    },
    centre,
    async click(target) {
      const { x, y } = typeof target === 'object' && 'x' in target ? target : await centre(target);
      await mouse('mouseMoved', x, y, { buttons: 0 });
      await mouse('mousePressed', x, y);
      await sleep(60);
      await mouse('mouseReleased', x, y);
      await sleep(250);
    },
    async hold(target, ms) {
      const { x, y } = typeof target === 'object' && 'x' in target ? target : await centre(target);
      await mouse('mouseMoved', x, y, { buttons: 0 });
      await mouse('mousePressed', x, y);
      await sleep(ms);
      await mouse('mouseReleased', x, y);
      await sleep(250);
    },
    /** Press, hold, move to `to` in steps, and stay pressed. Returns release(at). */
    async dragTo(from, to, { holdMs = 550, steps = 12 } = {}) {
      const a = typeof from === 'object' && 'x' in from ? from : await centre(from);
      const b = typeof to === 'object' && 'x' in to ? to : await centre(to);
      await mouse('mouseMoved', a.x, a.y, { buttons: 0 });
      await mouse('mousePressed', a.x, a.y);
      await sleep(holdMs);
      for (let i = 1; i <= steps; i++) {
        await mouse('mouseMoved', a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps);
        await sleep(25);
      }
      await sleep(200);
      return async (at = b) => {
        await mouse('mouseMoved', at.x, at.y);
        await sleep(50);
        await mouse('mouseReleased', at.x, at.y);
        await sleep(450);
      };
    },
    async type(text) {
      await send('Input.insertText', { text });
      await sleep(150);
    },
    async setFile(selector, path) {
      const { root } = await send('DOM.getDocument', { depth: -1 });
      const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
      if (!nodeId) throw new Error(`No file input: ${selector}`);
      await send('DOM.setFileInputFiles', { nodeId, files: [path] });
      await sleep(600);
    },
    async screenshot(path) {
      const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      writeFileSync(path, Buffer.from(data, 'base64'));
    },
    async close() {
      try { ws.close(); } catch { /* already closed */ }
      await shutdown();
    },
  };
  return page;
}
