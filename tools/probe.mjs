#!/usr/bin/env node
/**
 * 连到一个已经在跑的浏览器（默认 127.0.0.1:1200），看看它到底能让插件读到什么。
 *
 * 用途：用户说「课表明明开着，就是没导进来」时，先跑这个：
 *   node tools/probe.mjs
 *   node tools/probe.mjs --port 9222
 *
 * 它不 spawn、不关窗，只读。
 */
import { connectBrowser, evalInPage, listFrames, listPages, worldOf } from '../src/cdp.js';
import { COLLECT_JS, compactGrab, grabToText } from '../src/grab.js';

const args = process.argv.slice(2);
const port = (() => {
  const i = args.indexOf('--port');
  return i >= 0 ? Number(args[i + 1]) : 1200;
})();

const CONNECT_TIMEOUT = 8000;
const withTimeout = (p, ms, label) => Promise.race([
  p,
  new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} 超时`)), ms)),
]);

let b;
try {
  console.log(`连接 127.0.0.1:${port} …`);
  b = await withTimeout(connectBrowser(`http://127.0.0.1:${port}`), CONNECT_TIMEOUT, '连接');

  const pages = await listPages(b.cdp);
  console.log(`\n页面标签（${pages.length}）：`);
  for (const p of pages) console.log(`  · ${p.title}\n    ${p.url}`);

  console.log('\n逐个标签看表格：');
  let best = null;
  for (const p of pages) {
    let sid;
    try {
      sid = (await b.cdp.send('Target.attachToTarget', { targetId: p.targetId, flatten: true })).sessionId;
    } catch (e) {
      console.log(`  · ${p.title} → 挂不上：${e.message}`);
      continue;
    }
    try {
      const frames = await listFrames(b.cdp, sid);
      let payload = null;
      for (const f of frames) {
        try {
          const ctx = await worldOf(b.cdp, sid, f.id);
          const got = await evalInPage(b.cdp, sid, COLLECT_JS, ctx);
          if (got && (got.tables?.length || got.text)) payload = payload ?? got;
          if (got?.tables?.length) { payload = got; break; }
        } catch { /* frame 跳过 */ }
      }
      const compact = payload ? compactGrab(payload) : null;
      const cells = compact?.grids?.[0]?.cells ?? 0;
      console.log(`  · ${p.title} → frames=${frames.length} 表=${compact?.totalTables ?? 0} 最大格子=${cells}`);
      if (cells > (best?.cells ?? 0)) best = { p, sid, compact, cells };
    } catch (e) {
      console.log(`  · ${p.title} → 读失败：${e.message}`);
    }
  }

  if (best && best.cells > 0) {
    console.log(`\n最像课表的是：${best.p.title}\n${best.p.url}\n`);
    const text = grabToText(best.compact, { maxChars: 2500 });
    console.log(text.split('\n').slice(0, 24).join('\n'));
  } else {
    console.log('\n没有任何标签有像样的表格 —— 要么没打开到课表页，要么课表不是 <table> 渲染的。');
  }
} catch (e) {
  console.log(`失败：${e.message}`);
  process.exitCode = 1;
} finally {
  b?.close();
}
