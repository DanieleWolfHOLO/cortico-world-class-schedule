#!/usr/bin/env node
/**
 * 冒烟测试：验证「登录完就自动好」，并且**两条路都通**——
 *   1. DOM：页面里的 <table>
 *   2. 接口：页面自己 XHR 出来的 JSON（这所学校课表是接口渲染的典型情况）
 *
 * 起一个本地 HTTP 服务当假教务（127.0.0.1，不联网）：
 *   /kb      → 课表页面，加载后自己 fetch('/api/kb')
 *   /api/kb  → 课表 JSON
 *
 * 用法：node tools/smoke-auto.mjs
 */
import { createServer } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { evalInPage } from '../src/cdp.js';
import CLASS_SCHEDULE from '../src/index.js';

const KB_JSON = JSON.stringify({
  code: 0,
  data: {
    xq: '2026-2027-1',
    courses: [
      { kcmc: '高等数学', xqj: 1, jc: '1-2', cdmc: 'B203', jsxm: '王老师', zcd: '1-16' },
      { kcmc: '大学英语', xqj: 3, jc: '3-4', cdmc: '外语楼301', jsxm: '李老师', zcd: '1-16' },
      { kcmc: '体育', xqj: 5, jc: '7', cdmc: '操场', jsxm: '赵老师', zcd: '1,3,5,7' },
    ],
  },
});

const PAGE = `<!doctype html><meta charset="utf-8"><title>假教务 · 课表</title>
<h2>2026-2027-1 个人课表</h2>
<table>
  <tr><th>节次</th><th>星期一</th><th>星期二</th><th>星期三</th><th>星期四</th><th>星期五</th></tr>
  <tr><td>1-2</td><td>高等数学 B203</td><td></td><td>大学英语 外语楼301</td><td></td><td>体育 操场</td></tr>
  <tr><td>3-4</td><td></td><td>线性代数 A105</td><td>数据结构 机房A</td><td></td><td></td></tr>
</table>
<script>
  // 典型的「渲染完再拉一次接口」：这条响应只有网络层看得见内容
  fetch('/api/kb').then(r => r.json()).then(j => { window.__kb = j; });
</script>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer((req, res) => {
  if (req.url?.startsWith('/api/kb')) {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(KB_JSON);
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(PAGE);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const kbUrl = `http://127.0.0.1:${port}/kb`;

const dir = mkdtempSync(join(tmpdir(), 'ws-auto-'));
const events = [];
const host = {
  log: { info: (...a) => console.log('   [log]', ...a), warn: () => {} },
  pushEvent: async (e) => { events.push(e); console.log('   [event]', e.type); },
};

const world = CLASS_SCHEDULE.create({ dataDir: dir, cfg: CLASS_SCHEDULE.defaults() });
await world.start(host);

try {
  console.log('1. 打开登录窗（停在 about:blank，相当于「还没登录」）…');
  await world.openLogin({});
  await sleep(3000);
  console.log('   3 秒内不应有任何抓取事件：', events.length === 0 ? 'OK' : `FAIL(${events.length})`);

  console.log(`2. 模拟「登录完成，课表在新标签里打开」→ Target.createTarget(${kbUrl}) …`);
  // 复刻南财 jwglxt 的行为：课表不是导航当前页，而是**另开一个标签**。
  // 只盯启动时那个 about:blank 标签的话，永远等不到课表。
  await world.browser.cdp.send('Target.createTarget', { url: kbUrl });
  await sleep(1500);
  const firstTab = await evalInPage(world.browser.cdp, world.browser.sessionId, 'document.readyState');
  console.log(`   原标签仍是 about:blank：${firstTab === 'complete' ? 'OK' : '?'}`);

  console.log('3. 等它自己认（每 2 秒看一眼，要连续两次一致）…');
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline && !events.some((e) => e.type === 'schedule.grabbed')) await sleep(300);

  const hit = events.find((e) => e.type === 'schedule.grabbed');
  console.log(`   事件：${hit ? 'schedule.grabbed' : '(没等到)'}`);
  if (hit) {
    const dom = /节次 \| 星期一/.test(hit.text);
    const api = /接口 1/.test(hit.text) && /kcmc/.test(hit.text);
    console.log(`   DOM 那条路：${dom ? 'OK' : 'FAIL'}`);
    console.log(`   接口那条路：${api ? 'OK' : 'FAIL'}`);
    console.log('   推给模型的内容（片段）：');
    for (const l of hit.text.split('\n').slice(0, 6)) console.log(`     ${l}`);
    const idx = hit.text.indexOf('=== 页面自己调过的接口');
    if (idx >= 0) for (const l of hit.text.slice(idx).split('\n').slice(0, 8)) console.log(`     ${l}`);
    const ok = dom && api;
    console.log(ok ? '\n结果：PASS —— 零点击；DOM 与接口两条路同时命中' : '\n结果：FAIL');
    process.exitCode = ok ? 0 : 1;
  } else {
    process.exitCode = 1;
  }
} finally {
  await world.closeBrowser();
  await world.stop();
  server.close();
  await sleep(300);
}
