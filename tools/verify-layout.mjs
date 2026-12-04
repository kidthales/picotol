// Opt-in standalone headless Chromium/Edge layout & CSP QA script for dist/demo/index.html.
// Excluded from `npm test`, CI, and npm tarball `files`. Zero external npm dependencies.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { expandHex } from './color-utils.mjs';
import { distDir, isSameOrSubpath, resolveRealPath, root } from './path-jail.mjs';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const BROWSER_CANDIDATES = {
  win32: [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ],
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ],
  linux: [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
    '/snap/bin/chromium',
  ],
};

function findBrowserExecutable() {
  // Operator-controlled local overrides for opt-in dev QA; not CI-safe for untrusted inputs.
  const envOverride =
    process.env.PICOTOL_BROWSER_PATH || process.env.CHROME_PATH || process.env.EDGE_PATH;
  if (envOverride) {
    if (existsSync(envOverride)) {
      return envOverride;
    }
    throw new Error(`Browser override path does not exist: ${envOverride}`);
  }

  const candidates = BROWSER_CANDIDATES[process.platform] || BROWSER_CANDIDATES.linux;
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    'No local Chromium/Chrome/Edge executable found. Set PICOTOL_BROWSER_PATH, CHROME_PATH, or EDGE_PATH.'
  );
}

function startStaticServer(rootDir) {
  const resolvedRoot = resolveRealPath(rootDir);
  return new Promise((resolvePromise, reject) => {
    const server = createServer((req, res) => {
      try {
        const urlPath = new URL(req.url || '/', 'http://127.0.0.1').pathname;
        if (urlPath === '/favicon.ico') {
          res.writeHead(204);
          res.end();
          return;
        }
        const relPath = decodeURIComponent(urlPath).replace(/^\/+/, '');
        const candidate = resolve(resolvedRoot, relPath || 'demo/index.html');
        const target = resolveRealPath(candidate);

        if (!isSameOrSubpath(target, resolvedRoot) || !existsSync(target) || statSync(target).isDirectory()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }

        const mime = MIME_TYPES[extname(target).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
        res.end(readFileSync(target));
      } catch {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolvePromise({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

class CdpClient {
  #ws;
  #nextId = 1;
  #pending = new Map();
  #listeners = new Map();

  constructor(ws) {
    this.#ws = ws;
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id !== undefined) {
        const entry = this.#pending.get(msg.id);
        if (!entry) return;
        this.#pending.delete(msg.id);
        if (msg.error) {
          entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message}`));
        } else {
          entry.resolve(msg.result);
        }
        return;
      }
      if (msg.method) {
        const handlers = this.#listeners.get(msg.method);
        if (handlers) {
          for (const handler of handlers) handler(msg.params || {});
        }
      }
    });
  }

  on(method, handler) {
    if (!this.#listeners.has(method)) {
      this.#listeners.set(method, new Set());
    }
    this.#listeners.get(method).add(handler);
  }

  send(method, params = {}) {
    const id = this.#nextId++;
    return new Promise((resolvePromise, reject) => {
      this.#pending.set(id, { resolve: resolvePromise, reject, method });
      this.#ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      const text = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Evaluation failed';
      throw new Error(`Page evaluation error: ${text}`);
    }
    return res.result?.value;
  }

  close() {
    this.#ws.close();
  }
}

async function launchHeadlessBrowser(executablePath) {
  const userDataDir = mkdtempSync(join(tmpdir(), 'picotol-qa-'));
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--remote-debugging-port=0',
    '--window-size=1280,900',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];

  const proc = spawn(executablePath, args, {
    stdio: ['ignore', 'ignore', 'pipe'],
  });

  const cleanupProcessAndTemp = () => {
    try {
      proc.kill('SIGTERM');
    } catch {
      // ignore kill errors
    }
    try {
      rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors
    }
  };

  try {
    const wsBrowserUrl = await new Promise((resolvePromise, reject) => {
      let stderr = '';
      let settled = false;

      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        proc.stderr.off('data', onData);
        proc.stderr.resume();
        proc.off('error', onError);
        proc.off('exit', onExit);
        fn(value);
      };

      const onData = (chunk) => {
        stderr += chunk.toString('utf8');
        const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) {
          finish(resolvePromise, match[1]);
        }
      };

      const onError = (err) => finish(reject, err);
      const onExit = (code) =>
        finish(reject, new Error(`Browser exited prematurely with code ${code}.\nStderr:\n${stderr}`));

      const timer = setTimeout(() => {
        finish(reject, new Error(`Timed out waiting for browser DevTools endpoint.\nStderr:\n${stderr}`));
      }, 15000);

      proc.stderr.on('data', onData);
      proc.on('error', onError);
      proc.on('exit', onExit);
    });

    const port = new URL(wsBrowserUrl).port;
    const targetsRes = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await targetsRes.json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Could not find a page target in DevTools /json/list');
    }

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolvePromise, reject) => {
      ws.addEventListener('open', resolvePromise, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    const cdp = new CdpClient(ws);
    const cleanup = () => {
      try {
        cdp.close();
      } catch {
        // ignore close errors
      }
      cleanupProcessAndTemp();
    };

    return { cdp, cleanup };
  } catch (err) {
    cleanupProcessAndTemp();
    throw err;
  }
}

async function checkMeterLabelCollisions(cdp, context) {
  return cdp.evaluate(`(() => {
    const OVERLAP_EPSILON = 0.5;
    const rectsIntersect = (a, b) => {
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      return ox > OVERLAP_EPSILON && oy > OVERLAP_EPSILON;
    };
    const isVisible = (el) => {
      if (!el || el.closest('[hidden], details:not([open]) > :not(summary)')) return false;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const describeEl = (el) => {
      const tag = el.tagName.toLowerCase();
      const cls = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\\s+/).join('.')
        : '';
      const txt = (el.textContent || '').trim().slice(0, 30);
      return tag + cls + (txt ? '("' + txt + '")' : '');
    };
    const roundRect = (r) => ({
      left: Math.round(r.left * 10) / 10,
      top: Math.round(r.top * 10) / 10,
      right: Math.round(r.right * 10) / 10,
      bottom: Math.round(r.bottom * 10) / 10,
    });

    const labels = Array.from(document.querySelectorAll('.pt-meter-label, .pt-gauge-label, [data-label]'))
      .filter(isVisible)
      .map((el) => ({ el, rect: el.getBoundingClientRect() }));

    const labelCollisions = [];
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        if (rectsIntersect(labels[i].rect, labels[j].rect)) {
          labelCollisions.push({
            a: describeEl(labels[i].el),
            b: describeEl(labels[j].el),
            aRect: roundRect(labels[i].rect),
            bRect: roundRect(labels[j].rect),
          });
        }
      }
    }

    const siblingCollisions = [];
    for (const { el, rect } of labels) {
      const meter = el.closest('.pt-meter, .pt-gauge');
      if (!meter) continue;
      const siblings = new Set();
      if (meter.previousElementSibling) siblings.add(meter.previousElementSibling);
      if (meter.nextElementSibling) siblings.add(meter.nextElementSibling);
      const card = meter.closest('article, .pt-card');
      if (card) {
        const body = meter.closest('main, .pt-card-body, [data-card-body]');
        if (body && body.parentElement === card) {
          if (body.previousElementSibling) siblings.add(body.previousElementSibling);
          if (body.nextElementSibling) siblings.add(body.nextElementSibling);
        }
        for (const child of card.children) {
          if (child === meter || child === body) continue;
          if (child.matches('header, footer, .pt-card-header, .pt-card-footer')) {
            siblings.add(child);
          }
        }
      }
      for (const sibling of siblings) {
        if (!isVisible(sibling)) continue;
        const sibRect = sibling.getBoundingClientRect();
        if (rectsIntersect(rect, sibRect)) {
          siblingCollisions.push({
            label: describeEl(el),
            sibling: describeEl(sibling),
            labelRect: roundRect(rect),
            siblingRect: roundRect(sibRect),
          });
        }
      }
    }

    return {
      context: ${JSON.stringify(context)},
      labelsChecked: labels.length,
      labelCollisions,
      siblingCollisions,
    };
  })()`);
}

async function runLayoutChecks(cdp, baseUrl) {
  const consoleErrors = [];
  const runtimeExceptions = [];
  const logErrors = [];

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  cdp.on('Runtime.consoleAPICalled', (params) => {
    if (params.type === 'error') {
      const msg = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      consoleErrors.push(msg);
    }
  });

  cdp.on('Runtime.exceptionThrown', (params) => {
    const detail = params.exceptionDetails;
    runtimeExceptions.push(detail?.exception?.description || detail?.text || 'Uncaught exception');
  });

  cdp.on('Log.entryAdded', (params) => {
    const entry = params.entry;
    if (entry && (entry.level === 'error' || entry.source === 'security')) {
      logErrors.push(`[${entry.source}/${entry.level}] ${entry.text}`);
    }
  });

  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push({
          violatedDirective: e.violatedDirective,
          effectiveDirective: e.effectiveDirective,
          blockedURI: e.blockedURI,
        });
      });
    `,
  });

  const loadPromise = new Promise((resolvePromise) => {
    cdp.on('Page.loadEventFired', resolvePromise);
  });

  await cdp.send('Page.navigate', { url: `${baseUrl}/demo/index.html` });
  await loadPromise;
  await cdp.evaluate('document.fonts ? document.fonts.ready : Promise.resolve()');

  const failures = [];
  const report = {};

  // 1. Interactive control target sizes (>= 24x24px) at desktop viewport
  const controlAudit = await cdp.evaluate(`(() => {
    const selector = 'button, input:not([type="hidden"]), select, textarea, summary, [role="button"], .pt-copy-pill';
    const els = Array.from(document.querySelectorAll(selector));
    const undersized = [];
    let checked = 0;
    for (const el of els) {
      if (el.closest('[hidden], details:not([open]) > :not(summary)')) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      checked++;
      if (rect.width < 23.5 || rect.height < 23.5) {
        undersized.push({
          tag: el.tagName.toLowerCase(),
          type: el.getAttribute('type') || null,
          id: el.id || null,
          className: typeof el.className === 'string' ? el.className : '',
          text: (el.textContent || '').trim().slice(0, 40),
          width: Math.round(rect.width * 100) / 100,
          height: Math.round(rect.height * 100) / 100,
        });
      }
    }
    return { checked, undersized };
  })()`);
  report.interactiveControls = controlAudit;
  if (controlAudit.undersized.length > 0) {
    failures.push(
      `Interactive controls < 24x24px (${controlAudit.undersized.length}): ${JSON.stringify(controlAudit.undersized.slice(0, 5))}`
    );
  }

  // 2. RTL .pt-meter-mark label bounds check (in #rtl section at 1280px)
  const rtlMeterDesktop = await cdp.evaluate(`(() => {
    const marks = Array.from(document.querySelectorAll('#rtl .pt-meter-mark'));
    const outOfBounds = [];
    for (const mark of marks) {
      const meter = mark.closest('.pt-meter');
      const label = mark.querySelector('.pt-meter-label');
      if (!meter || !label) continue;
      const meterRect = meter.getBoundingClientRect();
      const labelRect = label.getBoundingClientRect();
      if (labelRect.width === 0 || labelRect.height === 0) {
        outOfBounds.push({ text: label.textContent, reason: 'empty rect' });
        continue;
      }
      if (labelRect.left < meterRect.left - 1 || labelRect.right > meterRect.right + 1) {
        outOfBounds.push({
          text: label.textContent,
          labelLeft: Math.round(labelRect.left * 10) / 10,
          labelRight: Math.round(labelRect.right * 10) / 10,
          meterLeft: Math.round(meterRect.left * 10) / 10,
          meterRight: Math.round(meterRect.right * 10) / 10,
        });
      }
    }
    return { checked: marks.length, outOfBounds };
  })()`);
  report.rtlMeterDesktop = rtlMeterDesktop;
  if (rtlMeterDesktop.checked === 0 || rtlMeterDesktop.outOfBounds.length > 0) {
    failures.push(`RTL .pt-meter-mark labels out of bounds (desktop): ${JSON.stringify(rtlMeterDesktop)}`);
  }

  const meterLabelCollisions = [];
  await cdp.evaluate(`document.documentElement.dir = 'ltr'; void document.documentElement.offsetHeight;`);
  meterLabelCollisions.push(await checkMeterLabelCollisions(cdp, '1280px-ltr'));
  await cdp.evaluate(`document.documentElement.dir = 'rtl'; void document.documentElement.offsetHeight;`);
  meterLabelCollisions.push(await checkMeterLabelCollisions(cdp, '1280px-rtl'));
  await cdp.evaluate(`document.documentElement.dir = 'ltr'; void document.documentElement.offsetHeight;`);

  // 3. 320px LTR Reflow
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 320,
    height: 800,
    deviceScaleFactor: 1,
    mobile: true,
  });
  const ltr320 = await cdp.evaluate(`(() => {
    document.documentElement.dir = 'ltr';
    void document.documentElement.offsetHeight;
    const offenders = [];
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('figure, .pt-table-wrap, pre, [style*="overflow"]')) continue;
      if (el.classList.contains('pt-skip-to-content') || el.classList.contains('pt-sr-only')) continue;
      let inScrollContainer = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') {
          inScrollContainer = true;
          break;
        }
      }
      if (inScrollContainer) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 1 && (r.right > 320.5 || r.left < -0.5)) {
        offenders.push({
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          className: typeof el.className === 'string' ? el.className : '',
          text: (el.textContent || '').trim().slice(0, 40),
          left: Math.round(r.left * 10) / 10,
          right: Math.round(r.right * 10) / 10,
        });
        if (offenders.length >= 8) break;
      }
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      offenders,
    };
  })()`);
  report.ltr320 = ltr320;
  if (ltr320.scrollWidth > 320 || ltr320.offenders.length > 0) {
    failures.push(
      `320px LTR reflow failed: scrollWidth=${ltr320.scrollWidth}, offenders=${JSON.stringify(ltr320.offenders)}`
    );
  }
  meterLabelCollisions.push(await checkMeterLabelCollisions(cdp, '320px-ltr'));

  // 4. 320px RTL Reflow + RTL .pt-meter-mark label bounds
  const rtl320 = await cdp.evaluate(`(() => {
    document.documentElement.dir = 'rtl';
    void document.documentElement.offsetHeight;
    const marks = Array.from(document.querySelectorAll('#rtl .pt-meter-mark'));
    const outOfBounds = [];
    for (const mark of marks) {
      const meter = mark.closest('.pt-meter');
      const label = mark.querySelector('.pt-meter-label');
      if (!meter || !label) continue;
      const meterRect = meter.getBoundingClientRect();
      const labelRect = label.getBoundingClientRect();
      if (labelRect.left < 0 || labelRect.right > 320 || labelRect.left < meterRect.left - 1 || labelRect.right > meterRect.right + 1) {
        outOfBounds.push({
          text: label.textContent,
          labelLeft: Math.round(labelRect.left * 10) / 10,
          labelRight: Math.round(labelRect.right * 10) / 10,
          meterLeft: Math.round(meterRect.left * 10) / 10,
          meterRight: Math.round(meterRect.right * 10) / 10,
        });
      }
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      rtlMarksChecked: marks.length,
      rtlMarksOutOfBounds: outOfBounds,
    };
  })()`);
  report.rtl320 = rtl320;
  if (rtl320.scrollWidth > 320) {
    failures.push(`320px RTL reflow failed: scrollWidth=${rtl320.scrollWidth} > 320`);
  }
  if (rtl320.rtlMarksOutOfBounds.length > 0) {
    failures.push(`320px RTL .pt-meter-mark labels out of bounds: ${JSON.stringify(rtl320.rtlMarksOutOfBounds)}`);
  }
  meterLabelCollisions.push(await checkMeterLabelCollisions(cdp, '320px-rtl'));
  await cdp.evaluate(`document.documentElement.dir = 'ltr'; void document.documentElement.offsetHeight;`);
  report.meterLabelCollisions = meterLabelCollisions;
  for (const audit of meterLabelCollisions) {
    if (audit.labelsChecked === 0 || audit.labelCollisions.length > 0 || audit.siblingCollisions.length > 0) {
      failures.push(`Meter label collision check failed (${audit.context}): ${JSON.stringify(audit)}`);
    }
  }

  // 5. Shadow DOM :host(...) custom property resolution
  const shadowAudit = await cdp.evaluate(`(async () => {
    const host = document.createElement('div');
    host.id = 'picotol-shadow-qa';
    host.setAttribute('data-theme', 'dark');
    host.setAttribute('data-accent', 'cyan');
    host.setAttribute('data-density', 'compact');
    const shadow = host.attachShadow({ mode: 'open' });
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/picotol.min.css';
    const loaded = new Promise((res, rej) => {
      link.addEventListener('load', res, { once: true });
      link.addEventListener('error', () => rej(new Error('Failed to load /picotol.min.css in Shadow DOM')), { once: true });
    });
    const probe = document.createElement('button');
    probe.className = 'pt-btn';
    probe.textContent = 'Shadow Probe';
    shadow.append(link, probe);
    document.body.appendChild(host);
    await loaded;
    const hostStyle = getComputedStyle(host);
    const probeStyle = getComputedStyle(probe);
    const result = {
      colorScheme: hostStyle.colorScheme,
      p1: hostStyle.getPropertyValue('--pt-p1').trim(),
      primary: hostStyle.getPropertyValue('--pt-primary').trim(),
      spacing: hostStyle.getPropertyValue('--pt-spacing').trim(),
      bg: hostStyle.getPropertyValue('--pt-bg').trim(),
      probeBg: probeStyle.backgroundColor,
    };
    host.remove();
    return result;
  })()`);
  report.shadowDom = shadowAudit;
  const tolSnapshot = JSON.parse(readFileSync(join(root, 'data', 'tol-qualitative.json'), 'utf8'));
  const expectedCyanP1 = expandHex(tolSnapshot.schemes.pale.colors[1].hex);
  const actualCyanP1 = expandHex(shadowAudit.p1);
  if (
    shadowAudit.colorScheme !== 'dark' ||
    actualCyanP1 !== expectedCyanP1 ||
    !shadowAudit.primary ||
    !/^0?\.5rem$/.test(shadowAudit.spacing) ||
    !shadowAudit.bg
  ) {
    failures.push(`Shadow DOM :host(...) custom property resolution failed: ${JSON.stringify(shadowAudit)}`);
  }

  // 6. Console, Runtime, Log & CSP errors
  const cspViolations = await cdp.evaluate('window.__cspViolations || []');
  report.errors = {
    consoleErrors,
    runtimeExceptions,
    logErrors,
    cspViolations,
  };
  if (consoleErrors.length > 0 || runtimeExceptions.length > 0 || logErrors.length > 0 || cspViolations.length > 0) {
    failures.push(`Console/Runtime/CSP errors detected: ${JSON.stringify(report.errors)}`);
  }

  return { report, failures };
}

async function main() {
  const demoIndex = join(distDir, 'demo', 'index.html');
  if (!existsSync(demoIndex)) {
    throw new Error(`Missing ${demoIndex}. Run "npm run build" first.`);
  }

  const executablePath = findBrowserExecutable();
  let server = null;
  let cleanup = null;

  try {
    const srv = await startStaticServer(distDir);
    server = srv.server;
    const browser = await launchHeadlessBrowser(executablePath);
    cleanup = browser.cleanup;

    const { report, failures } = await runLayoutChecks(browser.cdp, srv.baseUrl);
    console.log(JSON.stringify({ browser: executablePath, ...report }, null, 2));
    if (failures.length > 0) {
      console.error('\nLayout QA Failures:');
      for (const f of failures) {
        console.error(`  - ${f}`);
      }
      process.exitCode = 1;
    } else {
      console.log('\nverify:layout PASSED (0 failures)');
    }
  } finally {
    cleanup?.();
    if (server) {
      await new Promise((resolvePromise) => server.close(resolvePromise));
    }
  }
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
