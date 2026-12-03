/**
 * 极简 CDP 客户端：spawn 一个真实浏览器，用 Node 自带的 WebSocket 跟它说话。
 *
 * 为什么不用 puppeteer：它带 26 MB 依赖，而这个包只需要「开窗、导航、取 HTML」三件事。
 * Node 22+ 自带 WebSocket，够了。
 *
 * 设计约束：
 *   - 独立 profile 目录，绝不碰用户日常浏览器的 cookie 和登录态；
 *   - 只在本机回环口通信；
 *   - 有硬超时，浏览器起不来就报错，不静默挂住。
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';

const LAUNCH_TIMEOUT_MS = 20000;
const CALL_TIMEOUT_MS = 20000;

/** 找本机的 Chrome / Edge。返回 null 表示没找到。 */
export function findBrowser(explicit = '') {
  if (explicit && existsSync(explicit)) return explicit;
  const env = process.env;
  const cands = [
    join(env.ProgramFiles ?? '', 'Google/Chrome/Application/chrome.exe'),
    join(env['ProgramFiles(x86)'] ?? '', 'Google/Chrome/Application/chrome.exe'),
    join(env.LOCALAPPDATA ?? '', 'Google/Chrome/Application/chrome.exe'),
    join(env.ProgramFiles ?? '', 'Microsoft/Edge/Application/msedge.exe'),
    join(env['ProgramFiles(x86)'] ?? '', 'Microsoft/Edge/Application/msedge.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const p of cands) if (existsSync(p)) return p;
  return null;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDevtools(port, proc) {
  const deadline = Date.now() + LAUNCH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) throw new Error(`浏览器退出了（code ${proc.exitCode}）`);
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) {
        const v = await res.json();
        if (v.webSocketDebuggerUrl) return v.webSocketDebuggerUrl;
      }
    } catch { /* 还没起来 */ }
    await sleep(150);
  }
  throw new Error('浏览器 20 秒内没起来（调试端口没响应）');
}

/** 一个 CDP 连接。send() 支持带 sessionId 的页面级命令；on() 订阅事件。 */
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    this.closed = false;
    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id);
        clearTimeout(timer);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message}${msg.error.code ? ` (${msg.error.code})` : ''}`));
        else resolve(msg.result);
        return;
      }
      if (msg.method) {
        for (const fn of this.handlers.get(msg.method) ?? []) {
          try { fn(msg.params ?? {}, msg.sessionId); } catch { /* 订阅方的问题不拖垮连接 */ }
        }
      }
    });
    ws.addEventListener('close', () => {
      this.closed = true;
      for (const { reject, timer } of this.pending.values()) {
        clearTimeout(timer);
        reject(new Error('调试连接已关闭'));
      }
      this.pending.clear();
      this.handlers.clear();
    });
  }

  /** 订阅事件。返回取消订阅函数。 */
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, new Set());
    this.handlers.get(method).add(fn);
    return () => this.handlers.get(method)?.delete(fn);
  }

  send(method, params = {}, sessionId) {
    if (this.closed) return Promise.reject(new Error('调试连接已关闭'));
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP 超时: ${method}`));
      }, CALL_TIMEOUT_MS);
      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    try { this.ws.close(); } catch { /* ignore */ }
  }
}

/**
 * 开一个独立浏览器窗口。
 * @returns {Promise<{cdp: Cdp, proc: any, port: number, targetId: string, sessionId: string, close: () => void}>}
 */
export async function launchBrowser({ executable = '', profileDir, url = 'about:blank', width = 1280, height = 880 } = {}) {
  const file = findBrowser(executable);
  if (!file) throw new Error('这台电脑上没找到 Chrome 或 Edge，请在配置里填浏览器路径（browserPath）');
  if (!profileDir) throw new Error('缺少 profileDir');

  mkdirSync(profileDir, { recursive: true });
  const port = await freePort();
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-features=Translate',
    '--disable-backgrounding-occluded-windows',
    `--window-size=${width},${height}`,
    url,
  ];
  const proc = spawn(file, args, { windowsHide: false, stdio: ['ignore', 'ignore', 'pipe'] });
  proc.on('error', () => { /* 交给 waitForDevtools 的超时兜底 */ });

  const wsUrl = await waitForDevtools(port, proc);
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('连不上浏览器调试端口')), { once: true });
  });

  const cdp = new Cdp(ws);
  // 找到刚打开的那个页面
  const { targetInfos } = await cdp.send('Target.getTargets');
  const page = targetInfos.find((t) => t.type === 'page');
  if (!page) throw new Error('浏览器没有可用的页面');
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
  await cdp.send('Page.enable', {}, sessionId);

  const close = () => {
    cdp.close();
    try { proc.kill(); } catch { /* ignore */ }
  };

  return { cdp, proc, port, targetId: page.targetId, sessionId, close, executable: file };
}

/** 在页面（或某个 frame 的隔离世界）里求值，取回 JSON 值。 */
export async function evalInPage(cdp, sessionId, expression, contextId) {
  const params = { expression, returnByValue: true, awaitPromise: true };
  if (contextId) params.contextId = contextId;
  const res = await cdp.send('Runtime.evaluate', params, sessionId);
  if (res.exceptionDetails) {
    throw new Error(`页面脚本报错: ${res.exceptionDetails.text ?? 'unknown'}`);
  }
  return res.result?.value;
}

/**
 * 连到一个**已经开着**的浏览器（用户自己用 --remote-debugging-port 起的那种）。
 * 不 spawn、不杀进程；只借它的调试口读页面。
 */
export async function connectBrowser(browserURL = 'http://127.0.0.1:9222') {
  const res = await fetch(`${browserURL.replace(/\/$/, '')}/json/version`);
  if (!res.ok) throw new Error(`连不上 ${browserURL}`);
  const v = await res.json();
  const ws = new WebSocket(v.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('调试端口握手失败')), { once: true });
  });
  const cdp = new Cdp(ws);
  const pages = await listPages(cdp);
  const page = pages[0];
  if (!page) throw new Error('这个浏览器没有页面');
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: page.targetId, flatten: true });
  return {
    cdp, sessionId, targetId: page.targetId, port: Number(new URL(browserURL).port), executable: 'attached',
    close: () => { try { cdp.close(); } catch { /* ignore */ } },
  };
}

/** 列出所有页面级 target（不含 iframe / 后台页）。 */
export async function listPages(cdp) {
  const { targetInfos } = await cdp.send('Target.getTargets');
  return targetInfos.filter((t) => t.type === 'page');
}

/** 列出所有 frame（含子 frame）。 */
export async function listFrames(cdp, sessionId) {
  const { frameTree } = await cdp.send('Page.getFrameTree', {}, sessionId);
  const out = [];
  const walk = (node) => {
    if (!node) return;
    out.push({ id: node.frame.id, url: node.frame.url, name: node.frame.name ?? '' });
    for (const child of node.childFrames ?? []) walk(child);
  };
  walk(frameTree);
  return out;
}

/** 给某个 frame 建一个隔离世界，拿到 contextId。 */
export async function worldOf(cdp, sessionId, frameId) {
  const { executionContextId } = await cdp.send(
    'Page.createIsolatedWorld',
    { frameId, worldName: 'wakeup-grab' },
    sessionId,
  );
  return executionContextId;
}

export const PROFILE_DIR_NAME = 'browser';
export { join as joinPath };
